import { task } from "hardhat/config";

task("forge", "Forge (deploy) a new token using TokenForge")
  .addParam("name", "Token name")
  .addParam("symbol", "Token symbol")
  .addParam("supply", "Initial supply (in whole tokens)")
  .addOptionalParam("type", "Token type: erc20, erc721, erc1155", "erc20")
  .addOptionalParam("mintable", "Enable minting", "true")
  .addOptionalParam("burnable", "Enable burning", "true")
  .addOptionalParam("factory", "TokenForge factory address (deploys new one if not set)")
  .setAction(async (taskArgs, hre) => {
    const { ethers } = hre;
    const [deployer] = await ethers.getSigners();

    console.log("🔨 TokenForge - Token Deployer");
    console.log("==============================");
    console.log(`Deployer: ${deployer.address}`);
    console.log(`Type: ${taskArgs.type.toUpperCase()}`);
    console.log(`Name: ${taskArgs.name}`);
    console.log(`Symbol: ${taskArgs.symbol}`);
    console.log(`Supply: ${taskArgs.supply}`);

    let tokenForge;

    if (taskArgs.factory) {
      tokenForge = await ethers.getContractAt("TokenForge", taskArgs.factory);
      console.log(`Using existing factory: ${taskArgs.factory}`);
    } else {
      const TokenForge = await ethers.getContractFactory("TokenForge");
      tokenForge = await TokenForge.deploy(deployer.address);
      await tokenForge.waitForDeployment();
      console.log(`Factory deployed to: ${await tokenForge.getAddress()}`);
    }

    let tx;
    const type = taskArgs.type.toLowerCase();

    if (type === "erc20") {
      console.log("\nDeploying ERC20 token...");
      tx = await tokenForge.deployERC20(
        taskArgs.name,
        taskArgs.symbol,
        ethers.parseEther(taskArgs.supply),
        taskArgs.mintable === "true",
        taskArgs.burnable === "true"
      );
    } else if (type === "erc721") {
      console.log("\nDeploying ERC721 token...");
      tx = await tokenForge.deployERC721(
        taskArgs.name,
        taskArgs.symbol,
        `https://api.example.com/metadata/${taskArgs.symbol.toLowerCase()}/`,
        parseInt(taskArgs.supply),
        ethers.parseEther("0.01"),
        500 // 5% royalty
      );
    } else if (type === "erc1155") {
      console.log("\nDeploying ERC1155 token...");
      tx = await tokenForge.deployERC1155(
        `https://api.example.com/metadata/${taskArgs.symbol.toLowerCase()}/`,
        `https://api.example.com/contract/${taskArgs.symbol.toLowerCase()}`
      );
    } else {
      throw new Error(`Unknown token type: ${type}`);
    }

    const receipt = await tx.wait();
    console.log(`\n✅ Token forged successfully!`);
    console.log(`Transaction: ${receipt?.hash}`);
    console.log(`Gas used: ${receipt?.gasUsed.toString()}`);

    // Get the event data
    const tokenCount = await tokenForge.tokenCount();
    const token = await tokenForge.getToken(Number(tokenCount) - 1);
    console.log(`\n📋 Token Details:`);
    console.log(`  Address: ${token.contractAddress}`);
    console.log(`  Token ID: ${tokenCount - 1n}`);
    console.log(`  Deployed at: ${new Date(Number(token.deployedAt) * 1000).toISOString()}`);

    return {
      address: token.contractAddress,
      tokenId: Number(tokenCount) - 1,
    };
  });
