const { ethers } = require("hardhat");

async function main() {
    const [deployer] = await ethers.getSigners();
    const network = await ethers.provider.getNetwork();
    const chainId = Number(network.chainId);

    console.log("Deploying FeedbackOracle on chain:", chainId);
    console.log("Deploying with account:", deployer.address);
    console.log("Account balance:", ethers.formatEther(await deployer.provider.getBalance(deployer.address)), "BNB");

    // Pyth contract addresses on BNB Chain
    const PYTH_ADDRESSES = {
        56: "0x4D7E825f80bDf85e913E0DD2A2D54927e9dE1594", // BNB Mainnet
        97: "0xd7308b14BF4008e7C7196eC35610B1427C5702EA", // BNB Testnet
    };

    const pythAddress = PYTH_ADDRESSES[chainId];
    if (!pythAddress) {
        throw new Error(`Pyth address not configured for chain ID: ${chainId}`);
    }

    console.log("Using Pyth address:", pythAddress);

    console.log("\nDeploying FeedbackRewardToken...");
    const FeedbackRewardToken = await ethers.getContractFactory("FeedbackRewardToken");
    const rewardToken = await FeedbackRewardToken.deploy(
        "MemeDici Feedback Token",
        "MFBT",
        deployer.address
    );
    await rewardToken.waitForDeployment();
    const rewardTokenAddress = await rewardToken.getAddress();
    console.log("FeedbackRewardToken deployed to:", rewardTokenAddress);

    console.log("\nDeploying FeedbackOracle...");
    const FeedbackOracle = await ethers.getContractFactory("FeedbackOracle");
    const feedbackOracle = await FeedbackOracle.deploy(
        rewardTokenAddress,
        pythAddress,
        deployer.address
    );
    await feedbackOracle.waitForDeployment();
    const feedbackOracleAddress = await feedbackOracle.getAddress();
    console.log("FeedbackOracle deployed to:", feedbackOracleAddress);

    console.log("\nAuthorizing FeedbackOracle to mint tokens...");
    const authTx = await rewardToken.setMinterAuthorization(feedbackOracleAddress, true);
    await authTx.wait();
    console.log("Authorization complete");

    console.log("\nAuthorizing deployer as feedback signer...");
    const signerTx = await feedbackOracle.setSignerAuthorization(deployer.address, true);
    await signerTx.wait();
    console.log("Signer authorization complete");

    const fundAmount = ethers.parseEther("0.1");
    console.log("\nFunding contract with", ethers.formatEther(fundAmount), "BNB...");
    const fundTx = await feedbackOracle.fundContract({ value: fundAmount });
    await fundTx.wait();
    console.log("Contract funded");

    console.log("\n=== DEPLOYMENT SUMMARY ===");
    console.log("Chain ID:", chainId);
    console.log("Network:", getNetworkName(chainId));
    console.log("FeedbackRewardToken:", rewardTokenAddress);
    console.log("FeedbackOracle:", feedbackOracleAddress);
    console.log("Pyth Oracle:", pythAddress);
    console.log("Contract Balance:", ethers.formatEther(await ethers.provider.getBalance(feedbackOracleAddress)), "BNB");

    const config = await feedbackOracle.currentConfig();
    console.log("\n=== NETWORK CONFIGURATION ===");
    console.log("Min Feedback Interval:", config.minFeedbackInterval.toString(), "seconds");
    console.log("Max Price Age:", config.maxPriceAge.toString(), "seconds");
    console.log("Base Reward USD (cents):", config.baseRewardUSDCents.toString());
    console.log("Quality Bonus USD (cents):", config.qualityBonusUSDCents.toString());
    console.log("Native Token Price Feed ID:", config.nativeTokenPriceFeedId);
    console.log("Is Active:", config.isActive);

    const fs = require('fs');
    const deploymentData = {
        chainId,
        network: getNetworkName(chainId),
        timestamp: new Date().toISOString(),
        contracts: {
            FeedbackRewardToken: rewardTokenAddress,
            FeedbackOracle: feedbackOracleAddress,
            PythOracle: pythAddress
        },
        configuration: {
            minFeedbackInterval: config.minFeedbackInterval.toString(),
            maxPriceAge: config.maxPriceAge.toString(),
            baseRewardUSDCents: config.baseRewardUSDCents.toString(),
            qualityBonusUSDCents: config.qualityBonusUSDCents.toString(),
            nativeTokenPriceFeedId: config.nativeTokenPriceFeedId,
            isActive: config.isActive
        }
    };

    const fileName = `deployment-${getNetworkName(chainId)}-${chainId}.json`;
    fs.writeFileSync(fileName, JSON.stringify(deploymentData, null, 2));
    console.log(`\nDeployment data saved to: ${fileName}`);

    console.log("\n=== USAGE INSTRUCTIONS ===");
    console.log("1. Users submit feedback and receive signatures from your backend");
    console.log("2. Call processFeedback() with the proof and Pyth price update data");
    console.log("3. Users receive both ERC20 tokens and native BNB based on USD value");
    console.log("4. Quality ratings >= 7 receive bonus rewards");
    console.log("\nExample frontend integration:");
    console.log(`const oracle = new ethers.Contract("${feedbackOracleAddress}", abi, signer);`);
    console.log("await oracle.processFeedback(proof, priceUpdateData, { value: priceUpdateFee });");
}

function getNetworkName(chainId) {
    const networks = {
        56: "BNBMainnet",
        97: "BNBTestnet",
        31337: "Hardhat",
    };
    return networks[chainId] || `Unknown-${chainId}`;
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
