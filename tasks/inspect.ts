import { task } from "hardhat/config";

task("inspect", "Inspect a deployed contract's state")
  .addParam("address", "Contract address to inspect")
  .addParam("type", "Contract type: erc20, erc721, erc1155, forge")
  .addOptionalParam("factory", "TokenForge factory address for registry lookup")
  .setAction(async (taskArgs, hre) => {
    const { ethers } = hre;

    console.log("🔍 TokenForge - Contract Inspector");
    console.log("===================================");
    console.log(`Address: ${taskArgs.address}`);
    console.log(`Type: ${taskArgs.type}`);

    const code = await ethers.provider.getCode(taskArgs.address);
    if (code === "0x") {
      console.log("❌ No contract deployed at this address");
      return;
    }

    console.log(`\nBytecode size: ${(code.length - 2) / 2} bytes`);

    // Check code size limit
    const maxSize = 24576;
    const currentSize = (code.length - 2) / 2;
    const usage = ((currentSize / maxSize) * 100).toFixed(2);
    console.log(`Code size usage: ${usage}% of ${maxSize} byte limit`);

    const type = taskArgs.type.toLowerCase();

    if (type === "erc20" || type === "forge") {
      try {
        const token = await ethers.getContractAt("ERC20Template", taskArgs.address);
        const [name, symbol, totalSupply, decimals] = await Promise.all([
          token.name(),
          token.symbol(),
          token.totalSupply(),
          token.decimals(),
        ]);

        console.log("\n📊 ERC20 Token Info:");
        console.log(`  Name: ${name}`);
        console.log(`  Symbol: ${symbol}`);
        console.log(`  Decimals: ${decimals}`);
        console.log(`  Total Supply: ${ethers.formatEther(totalSupply)}`);
        console.log(`  Total Supply (wei): ${totalSupply.toString()}`);

        try {
          const mintable = await token.mintable();
          const burnable = await token.burnable();
          console.log(`  Mintable: ${mintable}`);
          console.log(`  Burnable: ${burnable}`);
        } catch {}
      } catch {
        console.log("Could not parse as ERC20Template");
      }
    }

    if (type === "erc721") {
      try {
        const nft = await ethers.getContractAt("ERC721Template", taskArgs.address);
        const [name, symbol, maxSupply, mintPrice] = await Promise.all([
          nft.name(),
          nft.symbol(),
          nft.maxSupply(),
          nft.mintPrice(),
        ]);

        console.log("\n🖼️ NFT Info:");
        console.log(`  Name: ${name}`);
        console.log(`  Symbol: ${symbol}`);
        console.log(`  Max Supply: ${maxSupply.toString()}`);
        console.log(`  Mint Price: ${ethers.formatEther(mintPrice)} ETH`);
      } catch {
        console.log("Could not parse as ERC721Template");
      }
    }

    // Check factory registry if provided
    if (taskArgs.factory) {
      try {
        const forge = await ethers.getContractAt("TokenForge", taskArgs.factory);
        const isToken = await forge.isToken(taskArgs.address);
        console.log(`\n🏭 Registered in TokenForge: ${isToken}`);
      } catch {
        console.log("Could not check factory registry");
      }
    }

    // Show ETH balance
    const balance = await ethers.provider.getBalance(taskArgs.address);
    console.log(`\n💰 ETH Balance: ${ethers.formatEther(balance)} ETH`);

    console.log("\n✅ Inspection complete");
  });
