import { ethers } from "ethers";

export interface VerificationConfig {
  apiKey: string;
  network: string;
  contractAddress: string;
  constructorArguments: any[];
  contractPath?: string;
  contractName?: string;
}

export interface VerificationResult {
  success: boolean;
  message: string;
  guid?: string;
}

export class ContractVerifier {
  private apiKey: string;
  private apiUrl: string;

  constructor(apiKey: string, network: string = "mainnet") {
    this.apiKey = apiKey;
    this.apiUrl = this.getApiUrl(network);
  }

  private getApiUrl(network: string): string {
    const urls: Record<string, string> = {
      mainnet: "https://api.etherscan.io/api",
      sepolia: "https://api-sepolia.etherscan.io/api",
      goerli: "https://api-goerli.etherscan.io/api",
      polygon: "https://api.polygonscan.com/api",
      arbitrum: "https://api.arbiscan.io/api",
      optimism: "https://api-optimistic.etherscan.io/api",
      base: "https://api.basescan.org/api",
    };
    return urls[network] || urls.mainnet;
  }

  /**
   * Submit a contract for verification on Etherscan
   */
  async verify(config: VerificationConfig): Promise<VerificationResult> {
    try {
      // Step 1: Get the source code from the contract
      const sourceCode = await this.getSourceCode(config.contractAddress);

      // Step 2: Submit verification request
      const body: any = {
        apikey: this.apiKey,
        module: "contract",
        action: "verifysourcecode",
        contractaddress: config.contractAddress,
        sourceCode: sourceCode,
        codeformat: "solidity-standard-json-input",
        contractname: config.contractPath
          ? `${config.contractPath}:${config.contractName || "Contract"}`
          : `contracts/${config.contractName || "Contract"}.sol:${config.contractName || "Contract"}`,
        compilerversion: "v0.8.24+commit.e11b9ed9",
        optimizationUsed: 1,
        runs: 200,
        constructorArguements: this.encodeConstructorArgs(config.constructorArguments),
      };

      const response = await fetch(this.apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(body),
      });

      const data = await response.json();

      if (data.status === "1") {
        return {
          success: true,
          message: "Verification submitted successfully",
          guid: data.result,
        };
      } else {
        return {
          success: false,
          message: data.result || "Verification failed",
        };
      }
    } catch (error: any) {
      return {
        success: false,
        message: error.message,
      };
    }
  }

  /**
   * Check verification status
   */
  async checkStatus(guid: string): Promise<VerificationResult> {
    const body = new URLSearchParams({
      apikey: this.apiKey,
      module: "contract",
      action: "checkverifystatus",
      guid,
    });

    const response = await fetch(`${this.apiUrl}?${body}`);
    const data = await response.json();

    return {
      success: data.status === "1",
      message: data.result,
    };
  }

  /**
   * Wait for verification to complete with polling
   */
  async waitForVerification(
    guid: string,
    maxAttempts: number = 30,
    intervalMs: number = 5000
  ): Promise<VerificationResult> {
    for (let i = 0; i < maxAttempts; i++) {
      const result = await this.checkStatus(guid);

      if (result.success || result.message.includes("Pass")) {
        return { success: true, message: "Contract verified successfully" };
      }

      if (
        result.message.includes("Already Verified") ||
        result.message.includes("Verified")
      ) {
        return { success: true, message: result.message };
      }

      if (i < maxAttempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, intervalMs));
      }
    }

    return {
      success: false,
      message: `Verification timed out after ${maxAttempts} attempts`,
    };
  }

  /**
   * Encode constructor arguments to hex
   */
  private encodeConstructorArgs(args: any[]): string {
    if (args.length === 0) return "";

    // Simple ABI encoding for common types
    const types = args.map((arg) => {
      if (typeof arg === "string" && arg.startsWith("0x") && arg.length === 42) {
        return "address";
      }
      if (typeof arg === "number" || typeof arg === "bigint") {
        return "uint256";
      }
      if (typeof arg === "boolean") {
        return "bool";
      }
      return "string";
    });

    return ethers.AbiCoder.defaultAbiCoder().encode(types, args).slice(2);
  }

  /**
   * Get source code from the blockchain (stub - actual implementation would read files)
   */
  private async getSourceCode(contractAddress: string): Promise<string> {
    // In a real implementation, this would read the compiled artifacts
    // and format them as a standard JSON input for Etherscan
    return JSON.stringify({
      language: "Solidity",
      sources: {},
      settings: {
        optimizer: { enabled: true, runs: 200 },
      },
    });
  }
}
