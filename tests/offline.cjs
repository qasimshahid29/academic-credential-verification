const {test}=require("node:test"), assert=require("node:assert/strict");
const fs=require("node:fs"), path=require("node:path");
const core=require("../web/core.js"), samples=require("../web/samples/manifest.json");
const pdf=name=>fs.readFileSync(path.join(__dirname,"../web/samples",name+".pdf"));
test("24 distinct fictional PDFs: verify exact files, ID status, edited files and revoked copies",async()=>{
  const db=core.demoRegistry();
  assert.equal(new Set(samples.map(s=>s.id)).size,24);
  for(const s of samples){
    const digest=await core.hash(pdf(s.id)), edited=await core.hash(pdf(s.id+"-edited"));
    assert.equal(digest,s.digest);db.issue(s.id,digest);
    assert.equal(core.result(db.verify(digest),digest),"Verified");
    assert.equal(core.result(db.lookup(s.id),""),"Active record");
    assert.equal(core.result(db.lookup(s.id),edited),"File mismatch");
    assert.equal(core.result(db.verify(edited),edited),"Unknown");
    if(s.revoked){
      db.revoke(s.id);
      assert.equal(core.result(db.verify(digest),digest),"Revoked");
      assert.equal(core.result(db.lookup(s.id),""),"Revoked");
    }
  }
});
test("reject duplicate identifiers and documents, repeated revocation and invalid IDs",()=>{
  const db=core.demoRegistry();db.issue("TEST-1","digest");
  assert.throws(()=>db.issue("TEST-1","other"));assert.throws(()=>db.issue("TEST-2","digest"));
  assert.throws(()=>db.revoke("NONE"));db.revoke("TEST-1");assert.throws(()=>db.revoke("TEST-1"));
  assert.equal(core.normalize(" demo-001 "),"DEMO-001");assert.throws(()=>core.normalize("a b"));
});
