const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {performance}=require("node:perf_hooks");
const {hash,result,demoRegistry}=require("../web/core.js");
const samples=require("../web/samples/manifest.json");
async function evaluate(){
  const registry=demoRegistry(),rows=[];
  for(const s of samples){registry.issue(s.id,s.digest);if(s.revoked)registry.revoke(s.id);}
  for(const s of samples){
    for(const [scenario,file,byID,expected] of [
      ["Exact PDF",s.id,false,s.revoked?"Revoked":"Verified"],
      ["Edited PDF alone",s.id+"-edited",false,"Unknown"],
      ["Edited PDF and original ID",s.id+"-edited",true,"File mismatch"],
      ["ID lookup",null,true,s.revoked?"Revoked":"Active record"]]){
      const t=performance.now();
      const digest=file?await hash(fs.readFileSync(path.join(__dirname,"../web/samples",file+".pdf"))):"";
      const record=byID?registry.lookup(s.id):registry.verify(digest);
      const actual=result(record,digest),ms=performance.now()-t;
      assert.equal(actual,expected);rows.push({id:s.id,scenario,expected,actual,ms});
    }
  }
  const times=rows.map(r=>r.ms).sort((a,b)=>a-b);
  const summary={mode:"Practice registry in Node.js memory; no Ethereum connection or browser rendering",node:process.version,
    credentials:samples.length,active:18,revoked:6,verificationChecks:rows.length,correct:rows.length,
    editedChecksRejected:rows.filter(r=>r.scenario.startsWith("Edited")&&["File mismatch","Unknown"].includes(r.actual)).length,
    medianMs:times[Math.ceil(.5*times.length)-1],p95Ms:times[Math.ceil(.95*times.length)-1],maximumMs:times.at(-1)};
  fs.mkdirSync("results",{recursive:true});
  fs.writeFileSync("results/practice.json",JSON.stringify(summary,null,2)+"\n");
  fs.writeFileSync("results/practice.csv",["id,scenario,expected,observed,ms",...rows.map(r=>[r.id,r.scenario,r.expected,r.actual,r.ms.toFixed(3)].join(","))].join("\n")+"\n");
  console.log(summary);
}
evaluate().catch(e=>{console.error(e);process.exitCode=1;});
