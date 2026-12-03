(function(root) {
  const empty = "0x" + "0".repeat(64);
  async function hash(bytes) {
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    return "0x" + Array.from(digest, n => n.toString(16).padStart(2,"0")).join("");
  }
  function normalize(id) {
    id = id.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9-]{3,63}$/.test(id)) throw Error("Use a 4–64 character ID with letters, digits or hyphens.");
    return id;
  }
  function result(record, fileHash) {
    if (!record || !record.issuer || /^0x0{40}$/i.test(record.issuer)) return "Unknown";
    if (fileHash && record.digest !== fileHash) return "File mismatch";
    if (record.revoked) return "Revoked";
    return fileHash ? "Verified" : "Active record";
  }
  function demoRegistry() {
    const records = new Map(), byHash = new Map();
    return {
      lookup: id => records.get(id),
      verify: digest => records.get(byHash.get(digest)),
      issue(id,digest) {
        if (records.has(id) || byHash.has(digest)) throw Error("The ID or document has already been issued.");
        records.set(id,{id,digest,issuer:"Demonstration university",issuedAt:Math.floor(Date.now()/1000),revoked:false});
        byHash.set(digest,id);
      },
      revoke(id) {
        const r = records.get(id);
        if (!r || r.revoked) throw Error("Choose an active credential ID.");
        r.revoked = true;
      }
    };
  }
  const api = {hash,normalize,result,demoRegistry,empty};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Credential = api;
})(globalThis);
