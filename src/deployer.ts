import { ethers } from "ethers";

export interface DeploymentConfig {
  name: string;
  symbol: string;
  supply: string;
  type: "erc20" | "erc721" | "erc1155";
  mintable?: boolean;
  burnable?: boolean;
  maxSupply?: number;
  mintPrice?: string;
  royaltyBps?: number;
  baseURI?: string;
}

export interface DeployedTokenInfo {
  address: string;
  tokenId: number;
  name: string;
  symbol: string;
  type: string;
  txHash: string;
  gasUsed: string;
}

export class TokenDeployer {
  private provider: ethers.Provider;
  private signer: ethers.Signer;
  private factoryAddress: string;
  private factory: ethers.Contract | null = null;

  constructor(
    provider: ethers.Provider,
    signer: ethers.Signer,
    factoryAddress: string
  ) {
    this.provider = provider;
    this.signer = signer;
    this.factoryAddress = factoryAddress;
  }

  /**
   * Initialize the factory contract connection
   */
  async init(): Promise<void> {
    const factoryABI = [
      "function deployERC20(string name, string symbol, uint256 supply, bool mintable, bool burnable) returns (address, uint256)",
      "function deployERC721(string name, string symbol, string baseURI, uint256 maxSupply, uint256 mintPrice, uint256 royaltyBps) returns (address, uint256)",
      "function deployERC1155(string uri, string contractURI) returns (address, uint256)",
      "function batchDeployERC20(tuple(string name, string symbol, uint256 supply, bool mintable, bool burnable)[] params) returns (address[])",
      "function tokenCount() view returns (uint256)",
      "function getToken(uint256 tokenId) view returns (tuple(address contractAddress, uint8 tokenType, string name, string symbol, uint256 deployedAt, address deployer))",
      "function isToken(address) view returns (bool)",
      "function getTokensByDeployer(address) view returns (uint256[])",
      "event TokenDeployed(uint256 indexed tokenId, address indexed contractAddress, uint8 tokenType, string name, string symbol, address indexed deployer)",
    ];

    this.factory = new ethers.Contract(this.factoryAddress, factoryABI, this.signer);
  }

  /**
   * Deploy a single token with gas estimation
   */
  async deploy(config: DeploymentConfig): Promise<DeployedTokenInfo> {
    if (!this.factory) throw new Error("Deployer not initialized. Call init() first.");

    let tx: ethers.ContractTransactionResponse;
    let gasEstimate: bigint;

    switch (config.type) {
      case "erc20": {
        const supply = ethers.parseEther(config.supply);
        gasEstimate = await this.factory.deployERC20.estimateGas(
          config.name,
          config.symbol,
          supply,
          config.mintable ?? true,
          config.burnable ?? true
        );

        const feeData = await this.provider.getFeeData();
        console.log(`Estimated gas: ${gasEstimate.toString()}`);
        console.log(`Gas price: ${feeData.gasPrice?.toString() ?? "N/A"}`);

        tx = await this.factory.deployERC20(
          config.name,
          config.symbol,
          supply,
          config.mintable ?? true,
          config.burnable ?? true
        );
        break;
      }

      case "erc721": {
        gasEstimate = await this.factory.deployERC721.estimateGas(
          config.name,
          config.symbol,
          config.baseURI ?? "",
          config.maxSupply ?? 10000,
          ethers.parseEther(config.mintPrice ?? "0.01"),
          config.royaltyBps ?? 500
        );

        tx = await this.factory.deployERC721(
          config.name,
          config.symbol,
          config.baseURI ?? "",
          config.maxSupply ?? 10000,
          ethers.parseEther(config.mintPrice ?? "0.01"),
          config.royaltyBps ?? 500
        );
        break;
      }

      case "erc1155": {
        gasEstimate = await this.factory.deployERC1155.estimateGas(
          config.baseURI ?? "",
          ""
        );

        tx = await this.factory.deployERC1155(config.baseURI ?? "", "");
        break;
      }

      default:
        throw new Error(`Unsupported token type: ${config.type}`);
    }

    const receipt = await tx.wait();
    if (!receipt) throw new Error("Transaction failed");

    // Parse the event to get the deployed address
    const event = receipt.logs.find((log) => {
      try {
        const parsed = this.factory!.interface.parseLog({
          topics: log.topics as string[],
          data: log.data,
        });
        return parsed?.name === "TokenDeployed";
      } catch {
        return false;
      }
    });

    let deployedAddress = "";
    let tokenId = 0;

    if (event) {
      const parsed = this.factory.interface.parseLog({
        topics: event.topics as string[],
        data: event.data,
      });
      if (parsed) {
        tokenId = Number(parsed.args[0]);
        deployedAddress = parsed.args[1];
      }
    }

    return {
      address: deployedAddress,
      tokenId,
      name: config.name,
      symbol: config.symbol,
      type: config.type,
      txHash: receipt.hash,
      gasUsed: receipt.gasUsed.toString(),
    };
  }

  /**
   * Get nonce for the deployer address
   */
  async getNonce(): Promise<number> {
    return await this.provider.getTransactionCount(await this.signer.getAddress());
  }

  /**
   * Estimate gas for a deployment
   */
  async estimateGas(config: DeploymentConfig): Promise<bigint> {
    if (!this.factory) throw new Error("Deployer not initialized");

    switch (config.type) {
      case "erc20":
        return this.factory.deployERC20.estimateGas(
          config.name,
          config.symbol,
          ethers.parseEther(config.supply),
          config.mintable ?? true,
          config.burnable ?? true
        );
      case "erc721":
        return this.factory.deployERC721.estimateGas(
          config.name,
          config.symbol,
          config.baseURI ?? "",
          config.maxSupply ?? 10000,
          ethers.parseEther(config.mintPrice ?? "0.01"),
          config.royaltyBps ?? 500
        );
      case "erc1155":
        return this.factory.deployERC1155.estimateGas(config.baseURI ?? "", "");
      default:
        throw new Error(`Unsupported type: ${config.type}`);
    }
  }

  /**
   * Batch deploy multiple ERC20 tokens
   */
  async batchDeploy(configs: DeploymentConfig[]): Promise<DeployedTokenInfo[]> {
    if (!this.factory) throw new Error("Deployer not initialized");

    const erc20Configs = configs.filter((c) => c.type === "erc20");
    if (erc20Configs.length === 0) throw new Error("No ERC20 configs for batch deploy");

    const params = erc20Configs.map((c) => ({
      name: c.name,
      symbol: c.symbol,
      supply: ethers.parseEther(c.supply),
      mintable: c.mintable ?? true,
      burnable: c.burnable ?? true,
    }));

    const gasEstimate = await this.factory.batchDeployERC20.estimateGas(params);
    console.log(`Batch gas estimate: ${gasEstimate.toString()}`);

    const tx = await this.factory.batchDeployERC20(params);
    const receipt = await tx.wait();
    if (!receipt) throw new Error("Batch deployment failed");

    // Parse events
    const results: DeployedTokenInfo[] = [];
    for (const log of receipt.logs) {
      try {
        const parsed = this.factory.interface.parseLog({
          topics: log.topics as string[],
          data: log.data,
        });
        if (parsed?.name === "TokenDeployed") {
          results.push({
            address: parsed.args[1],
            tokenId: Number(parsed.args[0]),
            name: parsed.args[3],
            symbol: parsed.args[4],
            type: "erc20",
            txHash: receipt.hash,
            gasUsed: receipt.gasUsed.toString(),
          });
        }
      } catch {}
    }

    return results;
  }

  /**
   * Get token info from the registry
   */
  async getTokenInfo(tokenId: number): Promise<{
    address: string;
    tokenType: number;
    name: string;
    symbol: string;
    deployedAt: number;
    deployer: string;
  }> {
    if (!this.factory) throw new Error("Deployer not initialized");
    const token = await this.factory.getToken(tokenId);
    return {
      address: token.contractAddress,
      tokenType: Number(token.tokenType),
      name: token.name,
      symbol: token.symbol,
      deployedAt: Number(token.deployedAt),
      deployer: token.deployer,
    };
  }
}
