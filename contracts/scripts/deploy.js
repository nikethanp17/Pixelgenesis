const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 Deploying PixelGenesis Smart Contract...");
  
  // Get the contract factory
  const PixelGenesis = await ethers.getContractFactory("PixelGenesis");
  
  // Deploy the contract
  const pixelGenesis = await PixelGenesis.deploy();
  
  await pixelGenesis.waitForDeployment();
  const contractAddress = await pixelGenesis.getAddress();
  
  console.log("✅ PixelGenesis deployed to:", contractAddress);
  console.log("📝 Transaction hash:", pixelGenesis.deploymentTransaction().hash);
  
  // Verify contract on Etherscan (for testnets/mainnet)
  // await hre.run("verify:verify", {
  //   address: contractAddress,
  //   constructorArguments: [],
  // });
  
  return contractAddress;
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });