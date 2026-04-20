const { ethers } = require("ethers");

/**
 * Feedback Oracle Integration Utilities
 * Helper functions for backend integration with the multi-chain feedback oracle system
 */

// Network configurations — BNB Chain (Four.meme AI Sprint target)
const NETWORK_CONFIGS = {
    56: { // BNB Mainnet
        name: "BNBMainnet",
        pythAddress: "0x4D7E825f80bDf85e913E0DD2A2D54927e9dE1594",
        nativeToken: "BNB",
        priceFeedId: "0x2f95862b045670cd22bee3114c39763a4a08beeb663b145d283c31d7d1101c4f"
    },
    97: { // BNB Testnet
        name: "BNBTestnet",
        pythAddress: "0xd7308b14BF4008e7C7196eC35610B1427C5702EA",
        nativeToken: "tBNB",
        priceFeedId: "0x2f95862b045670cd22bee3114c39763a4a08beeb663b145d283c31d7d1101c4f"
    }
};

/**
 * Generate cryptographic signature for feedback proof
 * @param {string} privateKey - Signer's private key
 * @param {string} userAddress - User's wallet address
 * @param {string} feedbackId - Unique feedback identifier
 * @param {number} timestamp - Unix timestamp
 * @returns {string} Signature hex string
 */
function signFeedback(privateKey, userAddress, feedbackId, timestamp) {
    const wallet = new ethers.Wallet(privateKey);
    
    // Create the same hash that the contract will verify
    const feedbackHash = ethers.utils.keccak256(
        ethers.utils.defaultAbiCoder.encode(
            ["address", "string", "uint256"],
            [userAddress, feedbackId, timestamp]
        )
    );
    
    // Sign the hash
    return wallet.signMessage(ethers.utils.arrayify(feedbackHash));
}

/**
 * Create a feedback proof object for contract interaction
 * @param {string} userAddress - User's wallet address
 * @param {string} feedbackId - Unique feedback identifier
 * @param {number} qualityRating - Rating from 1-10
 * @param {string} signature - Cryptographic signature
 * @param {number} timestamp - Unix timestamp (optional, defaults to now)
 * @returns {object} Feedback proof object
 */
function createFeedbackProof(userAddress, feedbackId, qualityRating, signature, timestamp = null) {
    if (!timestamp) {
        timestamp = Math.floor(Date.now() / 1000);
    }
    
    return {
        user: userAddress,
        feedbackId: feedbackId,
        qualityRating: qualityRating,
        timestamp: timestamp,
        signature: signature
    };
}

/**
 * Get Pyth price update data for a specific network
 * @param {number} chainId - Network chain ID
 * @returns {Promise<string[]>} Price update data array
 */
async function getPythPriceUpdateData(chainId) {
    const config = NETWORK_CONFIGS[chainId];
    if (!config) {
        throw new Error(`Unsupported chain ID: ${chainId}`);
    }
    
    // For Rootstock, return empty array since we use fixed pricing
    if (config.useFixedPrice) {
        return [];
    }
    
    try {
        const response = await fetch(
            `https://hermes.pyth.network/api/latest_price_feeds?ids[]=${config.priceFeedId}`
        );
        
        if (!response.ok) {
            throw new Error(`Failed to fetch price data: ${response.statusText}`);
        }
        
        const data = await response.json();
        return data.binary?.data ? [data.binary.data] : [];
    } catch (error) {
        console.warn(`Failed to get Pyth price data for ${config.name}:`, error.message);
        return [];
    }
}

/**
 * Calculate expected rewards for a given rating and network
 * @param {number} chainId - Network chain ID  
 * @param {number} qualityRating - Rating from 1-10
 * @param {number} tokenPriceUSD - Current token price in USD (optional for Rootstock)
 * @returns {object} Reward calculation
 */
function calculateExpectedRewards(chainId, qualityRating, tokenPriceUSD = null) {
    const config = NETWORK_CONFIGS[chainId];
    if (!config) {
        throw new Error(`Unsupported chain ID: ${chainId}`);
    }
    
    // USD amounts (in cents)
    const baseRewardCents = 1000; // $10.00
    const qualityBonusCents = 500; // $5.00
    const qualityThreshold = 7;
    
    const hasQualityBonus = qualityRating >= qualityThreshold;
    const totalUSDCents = baseRewardCents + (hasQualityBonus ? qualityBonusCents : 0);
    const totalUSD = totalUSDCents / 100;
    
    // ERC20 token rewards (fixed amounts)
    const baseTokens = 10;
    const bonusTokens = hasQualityBonus ? 5 : 0;
    const totalTokens = baseTokens + bonusTokens;
    
    // Native token calculation
    let nativeTokenAmount = 0;
    let priceUsed = tokenPriceUSD;
    
    if (config.useFixedPrice) {
        priceUsed = config.fixedPriceUSD;
    }
    
    if (priceUsed && priceUsed > 0) {
        nativeTokenAmount = totalUSD / priceUsed;
    }
    
    return {
        network: config.name,
        nativeToken: config.nativeToken,
        qualityRating,
        hasQualityBonus,
        rewards: {
            usdValue: totalUSD,
            erc20Tokens: totalTokens,
            nativeTokens: nativeTokenAmount,
            priceUsed: priceUsed
        }
    };
}

/**
 * Validate feedback proof structure
 * @param {object} proof - Feedback proof object
 * @returns {boolean} True if valid
 */
function validateFeedbackProof(proof) {
    if (!proof.user || !ethers.utils.isAddress(proof.user)) {
        return false;
    }
    
    if (!proof.feedbackId || typeof proof.feedbackId !== 'string') {
        return false;
    }
    
    if (!proof.qualityRating || proof.qualityRating < 1 || proof.qualityRating > 10) {
        return false;
    }
    
    if (!proof.timestamp || proof.timestamp > Math.floor(Date.now() / 1000)) {
        return false;
    }
    
    if (!proof.signature || !proof.signature.startsWith('0x')) {
        return false;
    }
    
    return true;
}

/**
 * Get network configuration
 * @param {number} chainId - Network chain ID
 * @returns {object} Network configuration
 */
function getNetworkConfig(chainId) {
    return NETWORK_CONFIGS[chainId] || null;
}

/**
 * Get all supported networks
 * @returns {object} All network configurations
 */
function getSupportedNetworks() {
    return NETWORK_CONFIGS;
}

/**
 * Format feedback for backend API
 * @param {object} feedbackData - Raw feedback data
 * @param {number} chainId - Target network chain ID
 * @returns {object} Formatted feedback data
 */
function formatFeedbackForAPI(feedbackData, chainId) {
    const network = getNetworkConfig(chainId);
    
    return {
        id: feedbackData.feedbackId,
        chainId: chainId,
        network: network?.name || 'Unknown',
        user: feedbackData.user,
        qualityRating: feedbackData.qualityRating,
        timestamp: feedbackData.timestamp,
        signature: feedbackData.signature,
        expectedRewards: calculateExpectedRewards(
            chainId, 
            feedbackData.qualityRating,
            feedbackData.tokenPrice
        )
    };
}

module.exports = {
    NETWORK_CONFIGS,
    signFeedback,
    createFeedbackProof,
    getPythPriceUpdateData,
    calculateExpectedRewards,
    validateFeedbackProof,
    getNetworkConfig,
    getSupportedNetworks,
    formatFeedbackForAPI
}; 