// Read-only. Supply the 24 sample records on your deployed registry first.
const fs=require("node:fs"), vm=require("node:vm"), path=require("node:path");
const {performance}=require("node:perf_hooks");
const ethers=require("../web/vendor/ethers.min.js"), Credential=require("../web/core.js");
const samples=require("../web/samples/manifest.json");
const context={ethers,Credential};vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname,"../web/chain.js"),"utf8"),context);
async function main(){
  const [rpc,address]=process.argv.slice(2);
  if(!rpc||!ethers.isAddress(address||""))throw Error("Usage: node scripts/check-sepolia.cjs RPC_URL CONTRACT_ADDRESS");
  const registry=await context.connectRegistry({rpc,address,chainId:11155111});
  try{
    const rows=[];
    for(const sample of samples){
      for(const [scenario,suffix,byId,expected] of [
        ["Exact PDF","",false,sample.revoked?"Revoked":"Verified"],
        ["Edited PDF","-edited",false,"Unknown"],
        ["Edited PDF and ID","-edited",true,"File mismatch"],
        ["ID only",null,true,sample.revoked?"Revoked":"Active record"]]){
        const start=performance.now();
        const digest=suffix===null?"":await Credential.hash(fs.readFileSync(path.join(__dirname,"../web/samples",sample.id+suffix+".pdf")));
        const r=byId?await registry.lookup(sample.id):await registry.verify(digest);
        rows.push({id:sample.id,scenario,expected,actual:Credential.result(r,digest),ms:performance.now()-start});
      }
    }
    const times=rows.map(r=>r.ms).sort((a,b)=>a-b);
    const correct=rows.filter(r=>r.actual===r.expected).length;
    const summary={network:"Sepolia",chainId:11155111,address,utc:new Date().toISOString(),correct,total:rows.length,
      timing:"Warm provider; file read + SHA-256 where applicable + RPC lookup; excludes user interaction and wallet transactions.",
      p95Ms:times[Math.ceil(times.length*.95)-1],maxMs:times.at(-1),under10s:times.filter(t=>t<10000).length,rows};
    fs.mkdirSync("results",{recursive:true});
    fs.writeFileSync("results/sepolia.json",JSON.stringify(summary,null,2)+"\n");
    console.log(correct+"/"+rows.length+" correct; maximum "+summary.maxMs.toFixed(1)+" ms. See results/sepolia.json.");
    if(correct!==rows.length||summary.under10s!==rows.length)process.exitCode=1;
  }finally{registry.close();}
}
main().catch(e=>{console.error(e.shortMessage||e.message);process.exitCode=1;});
