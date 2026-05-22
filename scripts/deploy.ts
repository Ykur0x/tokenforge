import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying TokenForge with account:", deployer.address);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance), "ETH");

  // Deploy TokenForge factory
  const TokenForge = await ethers.getContractFactory("TokenForge");
  const tokenForge = await TokenForge.deploy(deployer.address);
  await tokenForge.waitForDeployment();

  const forgeAddress = await tokenForge.getAddress();
  console.log("TokenForge deployed to:", forgeAddress);

  // Deploy a sample ERC20 token
  console.log("\nDeploying sample ERC20 token...");
  const tx = await tokenForge.deployERC20(
    "TokenForge Token",
    "TFG",
    ethers.parseEther("1000000"),
    true,
    true
  );
  const receipt = await tx.wait();

  // Get the token address from the event
  const event = receipt?.logs.find((log: any) => {
    try {
      return tokenForge.interface.parseLog({ topics: log.topics as string[], data: log.data })?.name === "TokenDeployed";
    } catch { return false; }
  });

  if (event) {
    const parsed = tokenForge.interface.parseLog({ topics: event.topics as string[], data: event.data });
    console.log("Sample ERC20 deployed to:", parsed?.args[1]);
    console.log("Token ID:", parsed?.args[0].toString());
  }

  console.log("\n--- Deployment Summary ---");
  console.log("TokenForge Factory:", forgeAddress);
  console.log("Network:", (await ethers.provider.getNetwork()).name);
  console.log("Chain ID:", (await ethers.provider.getNetwork()).chainId);
  console.log("Deployer:", deployer.address);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Deployment failed:", error);
    process.exit(1);
  });
