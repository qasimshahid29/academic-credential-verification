// Fresh local Ethereum VM per invocation; never broadcasts to a public network.
const {ethers,network}=require("hardhat");
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {performance}=require("node:perf_hooks");
const core=require("../web/core.js"), samples=require("../web/samples/manifest.json");
async function main(){
  assert.equal(network.name,"hardhat","Benchmark uses a fresh in-process Hardhat network only");
  const [admin,issuer,other]=await ethers.getSigners();
  const registry=await ethers.deployContract("CredentialRegistry");
  const deployment=await registry.deploymentTransaction().wait();
  const gas=[],rows=[];
  async function receipt(action,tx){gas.push({action,gasUsed:Number((await (await tx).wait()).gasUsed)});}
  const pdf=name=>fs.readFileSync(path.join(__dirname,"../web/samples",name+".pdf"));
  const idKey=id=>ethers.id(core.normalize(id));
  const id=idKey(samples[0].id),digest=samples[0].digest;
  async function denied(p,reason){await assert.rejects(p,e=>String(e).includes(reason));}
  await denied(registry.connect(other).setIssuer(other.address,true),"Administrator only");
  await denied(registry.connect(other).issue(id,digest),"Authorized issuers only");
  await receipt("authorize",registry.setIssuer(issuer.address,true));
  for(const s of samples)await receipt("issue",registry.connect(issuer).issue(idKey(s.id),s.digest));
  await denied(registry.issue(id,ethers.id("other")),"ID already issued");
  await denied(registry.issue(ethers.id("new"),digest),"Document already issued");
  await denied(registry.connect(other).revoke(id),"No revocation authority");
  for(const s of samples.filter(x=>x.revoked))await receipt("revoke",registry.connect(issuer).revoke(idKey(s.id)));
  await denied(registry.connect(issuer).revoke(idKey(samples.at(-1).id)),"Already revoked");
  async function check(s,scenario,expected,file,byId){
    const start=performance.now(), hash=file?await core.hash(pdf(file)):"";
    const r=byId?await registry.lookup(idKey(s.id)):(await registry.verify(hash))[1];
    const observed=core.result(r,hash),ms=performance.now()-start;
    rows.push({id:s.id,scenario,expected,observed,ms});assert.equal(observed,expected);
  }
  for(const s of samples){
    await check(s,"exact PDF",s.revoked?"Revoked":"Verified",s.id,false);
    await check(s,"ID status",s.revoked?"Revoked":"Active record",null,true);
    await check(s,"edited PDF with ID","File mismatch",s.id+"-edited",true);
    await check(s,"edited PDF alone","Unknown",s.id+"-edited",false);
  }
  await check({id:"ABSENT-ID"},"unknown ID","Unknown",null,true);
  await receipt("disable issuer",registry.setIssuer(issuer.address,false));
  await denied(registry.connect(issuer).issue(ethers.id("next"),ethers.id("next doc")),"Authorized issuers only");
  await denied(registry.connect(issuer).revoke(id),"No revocation authority");
  await receipt("administrator revocation",registry.connect(admin).revoke(id));
  assert.equal((await registry.lookup(id)).revoked,true);
  const times=rows.map(r=>r.ms).sort((a,b)=>a-b);
  const summary={environment:"In-process Hardhat EVM; synthetic PDFs; excludes browser interaction and public-network latency",
    date:new Date().toISOString(),distinctCredentials:samples.length,checks:rows.length,correct:rows.filter(r=>r.observed===r.expected).length,
    medianMs:times[Math.ceil(.5*times.length)-1],p95Ms:times[Math.ceil(.95*times.length)-1],maxMs:times.at(-1),
    under10s:times.filter(n=>n<10000).length,deploymentGas:Number(deployment.gasUsed),gas};
  fs.mkdirSync("results",{recursive:true});
  fs.writeFileSync("results/local-evm.json",JSON.stringify(summary,null,2)+"\n");
  fs.writeFileSync("results/local-evm.csv",["id,scenario,expected,observed,ms",...rows.map(r=>[r.id,r.scenario,r.expected,r.observed,r.ms.toFixed(3)].join(","))].join("\n")+"\n");
  console.log(summary);
}
main().catch(e=>{console.error(e);process.exitCode=1;});
