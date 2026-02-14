import { ethers, network } from "hardhat";

async function main() {
  console.log(`Deploying RecordStorage to network: ${network.name}`);

  const Factory = await ethers.getContractFactory("RecordStorage");
  const contract = await Factory.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log(`RecordStorage deployed at: ${address}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
