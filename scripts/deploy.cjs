const fs = require("node:fs");
const { ethers } = require("hardhat");
async function main() {
  const registry = await ethers.deployContract("CredentialRegistry");
  await registry.waitForDeployment();
  const address = await registry.getAddress();
  fs.writeFileSync("web/deployment.js", "window.registryDeployment = " + JSON.stringify({ address, chainId:31337, rpc:"http://127.0.0.1:8545" }) + ";\n");
  console.log("Local registry:", address, "Administrator:", await registry.administrator());
}
main().catch(e => { console.error(e); process.exitCode = 1; });
