const ABI = [
  "function administrator() view returns(address)",
  "function issuers(address) view returns(bool)",
  "function setIssuer(address,bool)",
  "function issue(bytes32,bytes32)", "function revoke(bytes32)",
  "function lookup(bytes32) view returns(tuple(bytes32 digest,address issuer,uint64 issuedAt,bool revoked))",
  "function verify(bytes32) view returns(bytes32 id,tuple(bytes32 digest,address issuer,uint64 issuedAt,bool revoked) record)"
];
async function connectRegistry(settings) {
  const {address, rpc, chainId} = settings;
  if (![31337,11155111].includes(Number(chainId))) throw Error("Choose a supported network.");
  const reader = new ethers.JsonRpcProvider(rpc);
  try {
    if (Number((await reader.getNetwork()).chainId) !== Number(chainId)) throw Error("RPC network does not match your selection.");
    if (!ethers.isAddress(address) || await reader.getCode(address) === "0x") throw Error("No contract at that address on this network.");
    const contract = new ethers.Contract(address, ABI, reader);
    await contract.administrator();
    const key = id => ethers.id(Credential.normalize(id));
    const unpack = (r,id) => ({id,digest:r.digest,issuer:r.issuer,issuedAt:Number(r.issuedAt),revoked:r.revoked});
    async function write(method,args) {
      if (!window.ethereum) throw Error("Install or enable MetaMask to sign a transaction.");
      const wallet = new ethers.BrowserProvider(window.ethereum);
      await wallet.send("eth_requestAccounts",[]);
      if (Number((await wallet.getNetwork()).chainId) !== Number(chainId)) throw Error("Switch MetaMask to the registry network.");
      const tx = await contract.connect(await wallet.getSigner())[method](...args);
      const receipt = await tx.wait();
      return "Confirmed in block " + receipt.blockNumber + " · " + receipt.gasUsed + " gas · " + receipt.hash;
    }
    return {lookup: async id => unpack(await contract.lookup(key(id)),id),
      verify: async digest => {const [id,r] = await contract.verify(digest); return unpack(r,id);},
      issue:(id,digest)=>write("issue",[key(id),digest]), revoke:id=>write("revoke",[key(id)]),
      setIssuer:(account,allow)=>write("setIssuer",[ethers.getAddress(account.trim()),allow]),
      close:()=>reader.destroy()
    };
  } catch(e) {reader.destroy();throw e;}
}
