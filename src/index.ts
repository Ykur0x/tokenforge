/**
 * TokenForge - Smart Contract Token Deployment Toolkit
 *
 * Main library export providing programmatic access to:
 * - Token deployment (ERC20, ERC721, ERC1155)
 * - Contract verification
 * - Template management
 * - Gas optimization utilities
 */

export { TokenDeployer } from "./deployer";
export type { DeploymentConfig, DeployedTokenInfo } from "./deployer";

export { ContractVerifier } from "./verifier";
export type { VerificationConfig, VerificationResult } from "./verifier";

export {
  TOKEN_TEMPLATES,
  getTemplate,
  listTemplates,
  getTemplatesByType,
  createConfigFromTemplate,
} from "./templates";
export type { TokenTemplate } from "./templates";

/**
 * Version of the TokenForge toolkit
 */
export const VERSION = "1.0.0";

/**
 * Supported token types
 */
export const TOKEN_TYPES = {
  ERC20: "erc20",
  ERC721: "erc721",
  ERC1155: "erc1155",
} as const;

/**
 * Network configurations
 */
export const NETWORKS = {
  mainnet: {
    chainId: 1,
    name: "Ethereum Mainnet",
    explorer: "https://etherscan.io",
  },
  sepolia: {
    chainId: 11155111,
    name: "Sepolia Testnet",
    explorer: "https://sepolia.etherscan.io",
  },
  polygon: {
    chainId: 137,
    name: "Polygon Mainnet",
    explorer: "https://polygonscan.com",
  },
  arbitrum: {
    chainId: 42161,
    name: "Arbitrum One",
    explorer: "https://arbiscan.io",
  },
  optimism: {
    chainId: 10,
    name: "Optimism",
    explorer: "https://optimistic.etherscan.io",
  },
  base: {
    chainId: 8453,
    name: "Base",
    explorer: "https://basescan.org",
  },
} as const;

/**
 * Helper to format token amounts
 */
export function formatTokenAmount(amount: string, decimals: number = 18): string {
  const value = BigInt(amount);
  const divisor = BigInt(10 ** decimals);
  const whole = value / divisor;
  const fraction = value % divisor;
  return `${whole}.${fraction.toString().padStart(decimals, "0").replace(/0+$/, "")}`;
}

/**
 * Helper to parse token amounts
 */
export function parseTokenAmount(amount: string, decimals: number = 18): string {
  const [whole, fraction = ""] = amount.split(".");
  const paddedFraction = fraction.padEnd(decimals, "0").slice(0, decimals);
  return (BigInt(whole) * BigInt(10 ** decimals) + BigInt(paddedFraction)).toString();
}
