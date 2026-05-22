import { ethers } from "hardhat";

interface TokenConfig {
  name: string;
  symbol: string;
  supply: string;
  mintable: boolean;
  burnable: boolean;
}

const BATCH_CONFIG: TokenConfig[] = [
  { name: "Governance Token", symbol: "GOV", supply: "50000000", mintable: true, burnable: true },
  { name: "Reward Token", symbol: "RWD", supply: "100000000", mintable: true, burnable: false },
  { name: "Utility Token", symbol: "UTL", supply: "25000000", mintable: false, burnable: true },
  { name: "Stable Points", symbol: "SPT", supply: "1000000000", mintable: true, burnable: true },
  { name: "Community Token", symbol: "CMT", supply: "10000000", mintable: false, burnable: false },
];

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Batch deploying with account:", deployer.address);

  const TokenForge = await ethers.getContractFactory("TokenForge");

  // Deploy the factory first
  const tokenForge = await TokenForge.deploy(deployer.address);
  await tokenForge.waitForDeployment();
  const forgeAddress = await tokenForge.getAddress();
  console.log("TokenForge deployed to:", forgeAddress);

  // Prepare batch params
  const params = BATCH_CONFIG.map((config) => ({
    name: config.name,
    symbol: config.symbol,
    supply: ethers.parseEther(config.supply),
    mintable: config.mintable,
    burnable: config.burnable,
  }));

  console.log(`\nBatch deploying ${params.length} ERC20 tokens...`);
  const tx = await tokenForge.batchDeployERC20(params);
  const receipt = await tx.wait();

  console.log("Gas used:", receipt?.gasUsed.toString());

  // Read back deployed tokens
  const tokenCount = await tokenForge.tokenCount();
  console.log(`\nTotal tokens deployed: ${tokenCount}`);

  for (let i = 0; i < tokenCount; i++) {
    const token = await tokenForge.getToken(i);
    console.log(`\nToken #${i}:`);
    console.log(`  Name: ${token.name}`);
    console.log(`  Symbol: ${token.symbol}`);
    console.log(`  Address: ${token.contractAddress}`);
    console.log(`  Type: ${["ERC20", "ERC721", "ERC1155"][token.tokenType]}`);
    console.log(`  Deployer: ${token.deployer}`);
  }

  console.log("\n✅ Batch deployment complete!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Batch deployment failed:", error);
    process.exit(1);
  });
