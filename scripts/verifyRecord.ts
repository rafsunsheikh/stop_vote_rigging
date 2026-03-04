import { ethers } from "ethers";
import dotenv from "dotenv";
import * as fs from "fs";

dotenv.config();

const RPC_URL =
  process.env.NEXT_PUBLIC_RPC_URL ||
  process.env.BASE_SEPOLIA_RPC_URL ||
  process.env.ARBITRUM_SEPOLIA_RPC_URL ||
  process.env.SEPOLIA_RPC_URL ||
  process.env.POLYGON_AMOY_RPC_URL;

const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;

const abi = [
  "function recordById(uint256 id) view returns (tuple(string data,string cid,uint64 createdAt,address signer))",
];

async function main() {
  if (!RPC_URL) throw new Error("Set RPC URL in env.");
  if (!CONTRACT_ADDRESS) throw new Error("Set CONTRACT_ADDRESS in env.");

  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const contract = new ethers.Contract(CONTRACT_ADDRESS, abi, provider);

  const idArg = process.env.RECORD_ID || process.argv[2];

  if (!idArg || isNaN(Number(idArg))) {
    throw new Error("Provide RECORD_ID (number) env/arg.");
  }

  const record = await contract.recordById(Number(idArg));
  console.log("Lookup by id:", idArg);

  console.log({
    data: record.data,
    cid: record.cid,
    createdAt: Number(record.createdAt),
    signer: record.signer,
  });
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
