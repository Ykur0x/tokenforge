import { run } from "hardhat";

async function main() {
  const contracts = [
    {
      address: process.env.TOKENFORGE_ADDRESS || "",
      constructorArguments: [process.env.OWNER_ADDRESS || ""],
    },
  ];

  for (const contract of contracts) {
    if (!contract.address) {
      console.log("Skipping verification: no contract address provided");
      continue;
    }

    try {
      console.log(`Verifying contract at ${contract.address}...`);
      await run("verify:verify", {
        address: contract.address,
        constructorArguments: contract.constructorArguments,
      });
      console.log(`✅ Contract ${contract.address} verified successfully`);
    } catch (error: any) {
      if (error.message.includes("Already Verified")) {
        console.log(`✅ Contract ${contract.address} is already verified`);
      } else {
        console.error(`❌ Verification failed for ${contract.address}:`, error.message);
      }
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Verification script failed:", error);
    process.exit(1);
  });
