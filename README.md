# TokenForge ⚒️

**Smart Contract Token Deployment Toolkit** — Deploy ERC20, ERC721, and ERC1155 tokens with a single command.

## Overview

TokenForge is a comprehensive toolkit for deploying, managing, and verifying ERC20/ERC721/ERC1155 smart contracts. Built with Hardhat, TypeScript, and ethers.js, it provides both CLI tools and programmatic APIs for token deployment with gas optimization, batch operations, and Etherscan verification.

## 🏗️ Modules

### 1. Token Factory (`contracts/TokenForge.sol`)
The core factory contract that deploys and manages tokens via CREATE2 for deterministic addresses. Maintains a registry of all deployed tokens with metadata.

### 2. ERC20 Template (`contracts/templates/ERC20Template.sol`)
Customizable ERC20 token with OpenZeppelin-based security. Supports:
- **Configurable minting** — Enable/disable post-deployment minting
- **Burnable tokens** — Optional burn and burnFrom capabilities
- **Pausable transfers** — Emergency pause mechanism
- **Role-based access** — MINTER_ROLE, PAUSER_ROLE, ADMIN_ROLE

### 3. ERC721 Template (`contracts/templates/ERC721Template.sol`)
NFT contract with built-in royalty support:
- **ERC-2981 royalties** — On-chain royalty information
- **Batch minting** — Mint multiple NFTs in one transaction
- **Configurable supply** — Set max supply limits
- **Mint pricing** — Built-in payment mechanism

### 4. ERC1155 Template (`contracts/templates/ERC1155Template.sol`)
Multi-token standard supporting both fungible and non-fungible tokens:
- **Multiple token types** — Create unlimited token IDs
- **Per-token pricing** — Individual mint prices per token ID
- **Supply limits** — Per-token max supply configuration
- **Contract metadata** — Contract-level URI support

### 5. Gas Optimizer (`contracts/libraries/GasOptimizer.sol`)
Library for gas-efficient batch operations:
- **Batch validation** — Efficient multi-address validation
- **Deterministic deployment** — CREATE2 address prediction
- **Savings calculator** — Estimate batch vs individual costs
- **Unchecked arithmetic** — Gas savings with unchecked increments

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/Ykur0x/tokenforge.git
cd tokenforge

# Install dependencies
npm install

# Compile contracts
npx hardhat compile

# Run tests
npx hardhat test
```

## 🚀 Usage

### CLI Commands

**Forge a new ERC20 token:**
```bash
npx hardhat forge --name "My Token" --symbol MTK --supply 1000000
```

**Forge an NFT collection:**
```bash
npx hardhat forge --name "My NFT" --symbol MNFT --supply 10000 --type erc721
```

**Inspect a deployed contract:**
```bash
npx hardhat inspect --address 0x... --type erc20
```

**Gas optimization analysis:**
```bash
npx hardhat optimize --count 10
```

### Deployment Scripts

**Deploy the factory:**
```bash
npx hardhat run scripts/deploy.ts
```

**Batch deploy tokens:**
```bash
npx hardhat run scripts/batch-deploy.ts
```

**Verify contracts on Etherscan:**
```bash
ETHERSCAN_API_KEY=xxx npx hardhat run scripts/verify.ts
```

### Programmatic API

```typescript
import { TokenDeployer, listTemplates, createConfigFromTemplate } from "tokenforge";

// Initialize deployer
const deployer = new TokenDeployer(provider, signer, factoryAddress);
await deployer.init();

// Deploy a single token
const result = await deployer.deploy({
  name: "My Token",
  symbol: "MTK",
  supply: "1000000",
  type: "erc20",
  mintable: true,
  burnable: true,
});

// Batch deploy
const configs = [
  { name: "Token A", symbol: "TKA", supply: "1000", type: "erc20" },
  { name: "Token B", symbol: "TKB", supply: "2000", type: "erc20" },
];
const results = await deployer.batchDeploy(configs);

// Use templates
const templates = listTemplates();
const config = createConfigFromTemplate("erc20-governance", {
  name: "DAO Token",
  symbol: "DAO",
});
```

## 📋 Contract Addresses

| Network | TokenForge Factory |
|---------|-------------------|
| Local   | `0x5FbDB2315678afecb367f032d93F642f64180aa3` |
| Sepolia | TBD |

## 🧪 Testing

```bash
# Run all tests
npx hardhat test

# Run with gas reporting
REPORT_GAS=true npx hardhat test

# Run specific test file
npx hardhat test test/TokenForge.test.ts
```

## 🤖 MiMo Integration

TokenForge integrates with MiMo (Xiaomi's AI model) for intelligent token deployment assistance:

- **Smart parameter suggestions** — MiMo analyzes your use case and recommends optimal token parameters
- **Gas optimization** — AI-powered gas estimation for batch operations
- **Contract verification** — Automated Etherscan verification flow
- **Template recommendations** — MiMo suggests the best template based on your project needs

MiMo's code generation capabilities enable rapid prototyping of custom token features on top of TokenForge's templates.

## 📁 Project Structure

```
tokenforge/
├── contracts/           # Solidity smart contracts
│   ├── TokenForge.sol   # Main factory contract
│   ├── templates/       # Token template contracts
│   └── libraries/       # Utility libraries
├── scripts/             # Deployment & automation scripts
├── tasks/               # Custom Hardhat tasks
├── test/                # Unit tests
├── src/                 # TypeScript library source
└── examples/            # Sample configurations
```

## ⚡ Gas Optimization

TokenForge uses several techniques to minimize gas costs:
- **Batch operations** — Deploy multiple tokens in a single transaction
- **Unchecked arithmetic** — Safe unchecked increments in loops
- **Efficient storage** — Packed structs and minimal storage writes
- **CREATE2** — Deterministic deployment for address prediction

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

## 🙏 Built With

- [Hardhat](https://hardhat.org/) — Ethereum development environment
- [OpenZeppelin](https://www.openzeppelin.com/contracts) — Secure smart contract library
- [ethers.js](https://docs.ethers.org/) — Ethereum library
- [TypeScript](https://www.typescriptlang.org/) — Type-safe JavaScript
