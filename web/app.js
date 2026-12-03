const h = React.createElement;
const {useState, useEffect} = React;
const preset = window.registryDeployment || {chainId:11155111,address:"",rpc:""};
function App() {
  const [reg,setReg]=useState(null), [live,setLive]=useState(null), [tab,setTab]=useState("Verify");
  const [busy,lock]=useState(false), [msg,show]=useState(null), [settings,configure]=useState(preset);
  useEffect(()=>{(async()=>{
    const demo=Credential.demoRegistry();
    for(const s of window.practiceSamples){demo.issue(s.id,s.digest);if(s.revoked)demo.revoke(s.id);}
    setReg(demo);
  })().catch(e=>show({title:"Startup error",body:e.message,bad:true}));},[]);
  const registry=live?.registry || reg;
  const label=(name,child)=>h("label",null,name,child);
  const inp=(name,placeholder,required=false,type="text")=>h("input",{name,placeholder,required,type});
  const idField=(required=false)=>label("Credential ID"+(required?"":" (optional)"),inp("id","e.g. DEMO-001",required));
  const fileField=(required=false)=>label("Degree PDF"+(required?"":" (optional)"),h("input",{type:"file",name:"file",accept:".pdf,application/pdf",required}));
  const submit=t=>h("button",{className:"primary",type:"submit",disabled:busy||!reg},busy?"Working…":t);
  const selectTab=t=>{setTab(t);show(null);};
  const field=(key,value)=>configure({...settings,[key]:value});
  async function act(e){
    e.preventDefault();if(busy)return;
    const data=new FormData(e.target);
    lock(true);show(null);
    try {
      if(tab==="Network"){
        const next=await connectRegistry(settings);
        live?.registry.close();setLive({registry:next,...settings});setTab("Verify");
        show({title:"Connected",body:"Public verification is ready."});return;
      }
      if(tab==="Issuers"){
        show({title:"Permission updated",body:await registry.setIssuer(data.get("account"),data.get("permission")==="grant")});return;
      }
      const raw=String(data.get("id")||"").trim(),id=raw?Credential.normalize(raw):"";
      const file=data.get("file");
      const digest=file?.name?await Credential.hash(await file.arrayBuffer()):"";
      if(tab==="Verify"){
        if(!id&&!digest)throw Error("Choose a degree PDF or enter its credential ID.");
        const r=id?await registry.lookup(id):await registry.verify(digest);
        const title=Credential.result(r,digest);
        const notes={"Verified":"The exact file matches an active registered credential.","Active record":"This ID is active. Upload the PDF to check the document itself.","Revoked":"The issuer or administrator withdrew this credential.","File mismatch":"The selected file differs from the document registered under this ID.","Unknown":id?"No credential is registered under this ID.":"This file has no registered fingerprint. It may be altered or never issued."};
        show({title,body:notes[title],bad:!["Verified","Active record"].includes(title),
          detail:r&&title!=="Unknown"?"Issuer: "+r.issuer+" · Issued: "+new Date(r.issuedAt*1000).toLocaleString():""});
      } else {
        const issue=tab==="Issue";
        const receipt=issue?await registry.issue(id,digest):await registry.revoke(id);
        show({title:issue?"Credential issued":"Credential revoked",body:id,detail:receipt||"Practice session updated."});
      }
    }catch(err){show({title:"Action could not be completed",bad:true,body:err.reason||err.shortMessage||err.message});}
    finally{lock(false);}
  }
  const forms={
    Verify:["Verify a credential","Choose a PDF, enter its ID, or supply both to check them together.",fileField(),idField(),submit("Check credential")],
    Issue:["Issue a credential","Enter an opaque credential ID and select the final PDF. Only its fingerprint and registry metadata are recorded.",idField(true),fileField(true),submit("Issue credential")],
    Revoke:["Revoke a credential","Revocation is permanent for this ID and file. A correction needs a new ID and a revised document.",idField(true),submit("Revoke credential")],
    Issuers:["Manage university accounts","The registry administrator grants or removes issuing permission.",label("University wallet address",inp("account","0x…",true)),label("Permission",h("select",{name:"permission"},h("option",{value:"grant"},"Grant issuing permission"),h("option",{value:"remove"},"Remove issuing permission"))),submit("Update permission")],
    Network:["Registry connection","Use your deployed contract address and an RPC endpoint for that network.",label("Network",h("select",{value:settings.chainId,onChange:e=>configure({chainId:Number(e.target.value),address:"",rpc:e.target.value==="31337"?"http://127.0.0.1:8545":""})},h("option",{value:11155111},"Sepolia"),h("option",{value:31337},"Local Hardhat"))),label("RPC URL",h("input",{type:"url",required:true,value:settings.rpc,onChange:e=>field("rpc",e.target.value)})),label("Contract address",h("input",{required:true,value:settings.address,onChange:e=>field("address",e.target.value)})),submit("Connect registry")]
  };
  const [title,intro,...fields]=forms[tab];
  const tabs=["Verify","Issue","Revoke",...(live?["Issuers"]:[]),"Network"];
  return h(React.Fragment,null,h("header",null,h("strong",null,"ACADEMIC RECORDS"),h("span",null,live?(Number(live.chainId)===31337?"Local Ethereum":"Sepolia"):"Practice mode")),
  h("h1",null,"Credential registry"),h("p",null,live?"Verify degrees against the connected university registry.":"Explore verification with fictional degrees. Practice changes last until this page is refreshed."),
  live&&h("small",null,"Contract "+live.address),
  h("nav",{"aria-label":"Registry actions"},...tabs.map(t=>h("button",{key:t,disabled:busy,"aria-pressed":tab===t,className:tab===t?"active":"",onClick:()=>selectTab(t)},t))),
  h("section",null,h("h2",null,title),h("p",null,intro),h("form",{key:tab,onSubmit:act},...fields),
  msg&&h("aside",{role:"status",className:msg.bad?"bad":""},h("strong",null,msg.title),h("div",null,msg.body),msg.detail&&h("small",null,msg.detail))),
  !live&&h("details",null,h("summary",null,"Practice documents"),h("p",null,"DEMO-001 is active. Its edited copy should fail. DEMO-024 has been revoked."),
  ...[["DEMO-001","Original PDF"],["DEMO-001-edited","Edited PDF"],["DEMO-024","Revoked PDF"],["DEMO-025","Unissued PDF"]].map(([id,text])=>h("a",{key:id,href:"samples/"+id+".pdf",download:true},text))),
  live&&tab==="Network"&&h("button",{disabled:busy,onClick:()=>{live.registry.close();setLive(null);selectTab("Verify");}},"Return to practice"),
  h("footer",null,"Documents are hashed on this device."));
}
ReactDOM.createRoot(document.getElementById("app")).render(h(App));
