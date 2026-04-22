const { ethers } = require("hardhat");
async function main() {
  const [d] = await ethers.getSigners();
  const bal = await d.provider.getBalance(d.address);
  const net = await ethers.provider.getNetwork();
  console.log("Deployer:", d.address);
  console.log("Balance :", ethers.formatEther(bal), "tBNB");
  console.log("ChainId :", net.chainId.toString());
}
main().catch(e => { console.error(e); process.exit(1); });
