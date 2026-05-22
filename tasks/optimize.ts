import { task } from "hardhat/config";

task("optimize", "Analyze gas optimization opportunities for token deployments")
  .addOptionalParam("factory", "TokenForge factory address")
  .addOptionalParam("count", "Number of tokens to simulate for batch analysis", "10")
  .setAction(async (taskArgs, hre) => {
    const { ethers } = hre;
    const [deployer] = await ethers.getSigners();

    console.log("⛽ TokenForge - Gas Optimization Analysis");
    console.log("==========================================");

    const count = parseInt(taskArgs.count);
    console.log(`\nAnalyzing batch deployment of ${count} tokens...\n`);

    // Deploy factory
    const TokenForge = await ethers.getContractFactory("TokenForge");
    const factory = await TokenForge.deploy(deployer.address);
    await factory.waitForDeployment();
    const forgeAddress = await factory.getAddress();

    // Test single deployment gas
    console.log("📝 Single Deployment Gas Costs:");
    const singleTx = await factory.deployERC20(
      "Test Token",
      "TEST",
      ethers.parseEther("1000000"),
      true,
      true
    );
    const singleReceipt = await singleTx.wait();
    const singleGas = singleReceipt!.gasUsed;
    console.log(`  ERC20 single deploy: ${singleGas.toString()} gas`);

    // Estimate batch gas
    const params = Array.from({ length: count }, (_, i) => ({
      name: `Batch Token ${i + 1}`,
      symbol: `BT${i + 1}`,
      supply: ethers.parseEther("1000000"),
      mintable: true,
      burnable: true,
    }));

    // Estimate gas for batch
    const batchGasEstimate = await factory.batchDeployERC20.estimateGas(params);
    console.log(`\n📦 Batch Deployment Analysis (${count} tokens):`);
    console.log(`  Estimated batch gas: ${batchGasEstimate.toString()}`);
    console.log(`  Estimated single total: ${(singleGas * BigInt(count)).toString()}`);
    console.log(`  Gas saved by batching: ${(singleGas * BigInt(count) - batchGasEstimate).toString()}`);
    console.log(`  Savings percentage: ${(((Number(singleGas) * count - Number(batchGasEstimate)) / (Number(singleGas) * count)) * 100).toFixed(2)}%`);

    // Actually execute batch to get real gas
    const batchTx = await factory.batchDeployERC20(params);
    const batchReceipt = await batchTx.wait();
    const actualBatchGas = batchReceipt!.gasUsed;

    console.log(`\n📊 Actual Batch Gas: ${actualBatchGas.toString()}`);
    console.log(`  Per-token average: ${(actualBatchGas / BigInt(count)).toString()}`);
    console.log(`  vs Individual per-token: ${singleGas.toString()}`);
    console.log(`  Actual savings: ${(((Number(singleGas) * count - Number(actualBatchGas)) / (Number(singleGas) * count)) * 100).toFixed(2)}%`);

    // Token type comparison
    console.log("\n🔄 Token Type Gas Comparison:");

    const erc721Tx = await factory.deployERC721(
      "Test NFT",
      "TNFT",
      "https://example.com",
      10000,
      ethers.parseEther("0.01"),
      500
    );
    const erc721Receipt = await erc721Tx.wait();
    console.log(`  ERC721 deploy: ${erc721Receipt!.gasUsed.toString()} gas`);

    const erc1155Tx = await factory.deployERC1155(
      "https://example.com/{id}",
      "https://example.com/contract"
    );
    const erc1155Receipt = await erc1155Tx.wait();
    console.log(`  ERC1155 deploy: ${erc1155Receipt!.gasUsed.toString()} gas`);

    // Summary
    console.log("\n📈 Optimization Summary:");
    console.log(`  Factory address: ${forgeAddress}`);
    console.log(`  Total tokens deployed: ${await factory.tokenCount()}`);
    console.log(`  Batch over individual: ${(((Number(singleGas) * count - Number(actualBatchGas)) / (Number(singleGas) * count)) * 100).toFixed(2)}% savings`);

    console.log("\n✅ Analysis complete");
  });
