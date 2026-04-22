const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

// Pyth oracle addresses on BNB Chain
const PYTH_ADDRESSES = {
  56: "0x4D7E825f80bDf85e913E0DD2A2D54927e9dE1594",
  97: "0xd7308b14BF4008e7C7196eC35610B1427C5702EA",
};

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const network = await hre.ethers.provider.getNetwork();
  const chainId = Number(network.chainId);

  console.log("=".repeat(60));
  console.log("🚀 Memedici end-to-end deployment");
  console.log("=".repeat(60));
  console.log("Deployer :", deployer.address);
  console.log("Chain ID :", chainId);
  console.log("Balance  :", hre.ethers.formatEther(await deployer.provider.getBalance(deployer.address)), "tBNB");

  const treasury = process.env.TREASURY_ADDRESS || deployer.address;
  const pythAddress = PYTH_ADDRESSES[chainId];
  if (!pythAddress) throw new Error(`No Pyth address for chainId=${chainId}`);
  console.log("Treasury :", treasury);
  console.log("Pyth     :", pythAddress);
  console.log("");

  // 1. SimpleAMM
  console.log("📦 [1/4] Deploying SimpleAMM...");
  const SimpleAMM = await hre.ethers.getContractFactory("SimpleAMM");
  const amm = await SimpleAMM.deploy();
  await amm.waitForDeployment();
  const ammAddress = await amm.getAddress();
  console.log("   ✓ SimpleAMM:", ammAddress);

  // 2. AgentLaunchpadCoreV2Ultra
  console.log("📦 [2/4] Deploying AgentLaunchpadCoreV2Ultra...");
  const Ultra = await hre.ethers.getContractFactory("AgentLaunchpadCoreV2Ultra");
  const ultra = await Ultra.deploy(treasury);
  await ultra.waitForDeployment();
  const ultraAddress = await ultra.getAddress();
  console.log("   ✓ AgentLaunchpadCoreV2Ultra:", ultraAddress);

  console.log("   🔗 Wiring: ultra.setAmm(amm)...");
  await (await ultra.setAmm(ammAddress)).wait();
  console.log("   🔗 Wiring: amm.setAuthorization(ultra, true)...");
  await (await amm.setAuthorization(ultraAddress, true)).wait();

  // 3. FeedbackRewardToken
  console.log("📦 [3/4] Deploying FeedbackRewardToken...");
  const RewardToken = await hre.ethers.getContractFactory("FeedbackRewardToken");
  const rewardToken = await RewardToken.deploy(
    "Memedici Feedback Token",
    "MFBT",
    deployer.address
  );
  await rewardToken.waitForDeployment();
  const rewardTokenAddress = await rewardToken.getAddress();
  console.log("   ✓ FeedbackRewardToken:", rewardTokenAddress);

  // 4. FeedbackOracle
  console.log("📦 [4/4] Deploying FeedbackOracle...");
  const Oracle = await hre.ethers.getContractFactory("FeedbackOracle");
  const oracle = await Oracle.deploy(rewardTokenAddress, pythAddress, deployer.address);
  await oracle.waitForDeployment();
  const oracleAddress = await oracle.getAddress();
  console.log("   ✓ FeedbackOracle:", oracleAddress);

  console.log("   🔗 Authorizing oracle to mint reward tokens...");
  await (await rewardToken.setMinterAuthorization(oracleAddress, true)).wait();
  console.log("   🔗 Authorizing deployer as feedback signer...");
  await (await oracle.setSignerAuthorization(deployer.address, true)).wait();

  console.log("");
  console.log("=".repeat(60));
  console.log("✅ Deployment complete");
  console.log("=".repeat(60));
  console.log("SimpleAMM               :", ammAddress);
  console.log("AgentLaunchpadCoreV2Ultra:", ultraAddress);
  console.log("FeedbackRewardToken     :", rewardTokenAddress);
  console.log("FeedbackOracle          :", oracleAddress);

  // Persist addresses to JSON
  const deployment = {
    network: hre.network.name,
    chainId,
    deployer: deployer.address,
    treasury,
    pyth: pythAddress,
    timestamp: new Date().toISOString(),
    contracts: {
      SimpleAMM: ammAddress,
      AgentLaunchpadCoreV2Ultra: ultraAddress,
      FeedbackRewardToken: rewardTokenAddress,
      FeedbackOracle: oracleAddress,
    },
  };
  const outDir = path.join(__dirname, "..", "deployments");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, `${hre.network.name}.json`);
  fs.writeFileSync(outPath, JSON.stringify(deployment, null, 2));
  console.log("📄 Addresses saved to:", outPath);

  console.log("");
  console.log("🔍 Verify on BscScan:");
  console.log(`   npx hardhat verify --network ${hre.network.name} ${ammAddress}`);
  console.log(`   npx hardhat verify --network ${hre.network.name} ${ultraAddress} ${treasury}`);
  console.log(`   npx hardhat verify --network ${hre.network.name} ${rewardTokenAddress} "Memedici Feedback Token" "MFBT" ${deployer.address}`);
  console.log(`   npx hardhat verify --network ${hre.network.name} ${oracleAddress} ${rewardTokenAddress} ${pythAddress} ${deployer.address}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("❌ Deployment failed:", err);
    process.exit(1);
  });
