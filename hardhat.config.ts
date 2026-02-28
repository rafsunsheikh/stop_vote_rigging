import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import "hardhat-gas-reporter";
import "solidity-coverage";
import * as dotenv from "dotenv";

dotenv.config();

const {
  SEPOLIA_RPC_URL,
  BASE_SEPOLIA_RPC_URL,
  ARBITRUM_SEPOLIA_RPC_URL,
  POLYGON_AMOY_RPC_URL,
  PRIVATE_KEY,
  ETHERSCAN_API_KEY,
} = process.env;

const accounts = PRIVATE_KEY ? [PRIVATE_KEY] : [];

const config: HardhatUserConfig = {
  defaultNetwork: "sepolia",
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: { enabled: true, runs: 200 },
    },
  },
  networks: {
    hardhat: {},
    sepolia: {
      url: SEPOLIA_RPC_URL || "",
      accounts,
    },
    "base-sepolia": {
      url: BASE_SEPOLIA_RPC_URL || "",
      accounts,
    },
    "arbitrum-sepolia": {
      url: ARBITRUM_SEPOLIA_RPC_URL || "",
      accounts,
    },
    "polygon-amoy": {
      url: POLYGON_AMOY_RPC_URL || "",
      accounts,
    },
  },
  gasReporter: {
    enabled: process.env.GAS_REPORT === "true",
    currency: "USD",
    coinmarketcap: process.env.CMC_API_KEY || "",
    token: "ETH",
  },
  typechain: {
    outDir: "typechain-types",
    target: "ethers-v6",
  },
  etherscan: {
    apiKey: ETHERSCAN_API_KEY || "",
    customChains: [
      {
        network: "base-sepolia",
        chainId: 84532,
        urls: {
          apiURL: "https://api-sepolia.basescan.org/api",
          browserURL: "https://sepolia.basescan.org"
        },
      },
    ],
  },

  mocha: {
    timeout: 60000,
  },
};

export default config;
