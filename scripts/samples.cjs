const fs = require("node:fs");
const path = require("node:path");
const {createHash} = require("node:crypto");
const dir = path.resolve(__dirname,"../web/samples");
fs.mkdirSync(dir,{recursive:true});
function pdf(id,grade) {
  const lines = ["DEMONSTRATION UNIVERSITY","SAMPLE ACADEMIC CREDENTIAL","Bachelor of Financial Technology","Fictional student " + id.slice(-3),"Credential ID: " + id,"Award classification: " + grade,"Synthetic example for classroom testing only."];
  const stream = "BT /F1 16 Tf 65 710 Td 30 TL " + lines.map(x=>"("+x+") Tj T*").join("\n") + " ET";
  const objects = ["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [3 0 R] /Count 1 >>","<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>","<< /Length "+stream.length+" >>\nstream\n"+stream+"\nendstream"];
  let out = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((v,i)=>{offsets.push(out.length);out+=(i+1)+" 0 obj\n"+v+"\nendobj\n";});
  const start = out.length;
  out+="xref\n0 6\n0000000000 65535 f \n"+offsets.slice(1).map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("");
  return Buffer.from(out+"trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n"+start+"\n%%EOF\n");
}
const entries=[];
for(let n=1;n<=24;n++){
  const id="DEMO-"+String(n).padStart(3,"0"), original=pdf(id,"Merit");
  fs.writeFileSync(path.join(dir,id+".pdf"),original);
  fs.writeFileSync(path.join(dir,id+"-edited.pdf"),pdf(id,"Honours"));
  entries.push({id,digest:"0x"+createHash("sha256").update(original).digest("hex"),revoked:n>18});
}
fs.writeFileSync(path.join(dir,"manifest.json"),JSON.stringify(entries,null,2)+"\n");
fs.writeFileSync(path.join(dir,"DEMO-025.pdf"),pdf("DEMO-025","Merit"));
fs.writeFileSync(path.join(dir,"manifest.js"),"window.practiceSamples = "+JSON.stringify(entries)+";\n");
