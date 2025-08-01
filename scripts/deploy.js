const { ethers } = require("hardhat");

async function main() {
    const SmileAnalyzer = await ethers.getContractFactory("SmileAnalyzer");

    const gasPrice = ethers.parseUnits("20", "gwei");
    const gasLimit = 5000000;

    const contract = await SmileAnalyzer.deploy({ gasPrice, gasLimit });

    // Wait for the deployment to be mined
    await contract.waitForDeployment();

    console.log("✅ Contract deployed to:", await contract.getAddress());
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});

