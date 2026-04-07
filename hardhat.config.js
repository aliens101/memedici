require("@nomicfoundation/hardhat-toolbox");
require("@nomicfoundation/hardhat-verify");
require("@openzeppelin/hardhat-upgrades");
require("hardhat-gas-reporter");
require("solidity-coverage");
require("dotenv").config();

// Pyth Oracle Contract Addresses (BNB Chain)
// BNB Mainnet: 0x4D7E825f80bDf85e913E0DD2A2D54927e9dE1594
// BNB Testnet: 0xd7308b14BF4008e7C7196eC35610B1427C5702EA
//
// Entropy Contract Addresses for different networks
// Refer to: https://docs.pyth.network/entropy/contract-addresses
const ENTROPY_ADDRESSES = {
  // Ethereum
  1: "0x41c9e39574F40Ad34c79f1C99B66A45eFB830d4c",
  11155111: "0x41c9e39574F40Ad34c79f1C99B66A45eFB830d4c",

  // BNB Chain
  56: "0x41c9e39574F40Ad34c79f1C99B66A45eFB830d4c", // BNB Mainnet
  97: "0x41c9e39574F40Ad34c79f1C99B66A45eFB830d4c", // BNB Testnet
};

function getAccounts() {
  let pk = process.env.PRIVATE_KEY;
  if (!pk) return [];
  if (!pk.startsWith("0x")) pk = "0x" + pk;
  return [pk];
}

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 1, // Size-optimized to fit within the 24KB EVM contract size limit
      },
      viaIR: true,
      metadata: {
        bytecodeHash: "none",
      },
      outputSelection: {
        "*": {
          "*": ["evm.bytecode", "evm.deployedBytecode", "abi"]
        }
      },
    },
  },
  networks: {
    hardhat: {
      chainId: 31337,
      forking: process.env.MAINNET_RPC_URL ? {
        url: process.env.MAINNET_RPC_URL,
        blockNumber: 18500000,
      } : undefined,
    },
    localhost: {
      url: "http://127.0.0.1:8545",
      chainId: 31337,
    },
    // BNB Chain — primary deployment target for Four.meme AI Sprint
    bsc: {
      url: process.env.BSC_RPC_URL || "https://bsc-dataseed.binance.org",
      accounts: getAccounts(),
      chainId: 56,
      gasPrice: "auto",
      timeout: 60000,
    },
    bscTestnet: {
      url: process.env.BSC_TESTNET_RPC_URL || "https://data-seed-prebsc-1-s1.binance.org:8545",
      accounts: getAccounts(),
      chainId: 97,
      gasPrice: "auto",
      timeout: 60000,
    },
  },
  etherscan: {
    apiKey: {
      bsc: process.env.BSCSCAN_API_KEY,
      bscTestnet: process.env.BSCSCAN_API_KEY,
    },
  },
  gasReporter: {
    enabled: process.env.REPORT_GAS !== undefined,
    currency: "USD",
    gasPrice: 5,
    coinmarketcap: process.env.COINMARKETCAP_API_KEY,
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
  mocha: {
    timeout: 40000,
  },
};

module.exports.ENTROPY_ADDRESSES = ENTROPY_ADDRESSES;
