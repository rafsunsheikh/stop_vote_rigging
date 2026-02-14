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
  "function getRecord(bytes32 hash) view returns (tuple(bytes32 dataHash,string cid,uint64 createdAt,address signer))",
  "function recordById(uint256 id) view returns (tuple(bytes32 dataHash,string cid,uint64 createdAt,address signer))",
];

function computeHash(): string | null {
  const data = process.env.VERIFY_DATA || process.argv[3];
  if (!data) return null;
  if (fs.existsSync(data) && fs.statSync(data).isFile()) {
    return ethers.keccak256(ethers.toUtf8Bytes(fs.readFileSync(data, "utf8")));
  }
  return ethers.keccak256(ethers.toUtf8Bytes(data));
}

async function main() {
  if (!RPC_URL) throw new Error("Set RPC URL in env.");
  if (!CONTRACT_ADDRESS) throw new Error("Set CONTRACT_ADDRESS in env.");

  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const contract = new ethers.Contract(CONTRACT_ADDRESS, abi, provider);

  const idArg = process.env.RECORD_ID || process.argv[2];
  const dataHashArg = process.env.RECORD_HASH || process.argv[2];

  let record;
  if (idArg && !isNaN(Number(idArg))) {
    record = await contract.recordById(Number(idArg));
    console.log("Lookup by id:", idArg);
  } else if (dataHashArg) {
    record = await contract.getRecord(dataHashArg as string);
    console.log("Lookup by hash:", dataHashArg);
  } else {
    throw new Error("Provide RECORD_ID (number) or RECORD_HASH (0x...) env/arg.");
  }

  console.log({
    dataHash: record.dataHash,
    cid: record.cid,
    createdAt: Number(record.createdAt),
    signer: record.signer,
  });

  const recomputed = computeHash();
  if (recomputed) {
    console.log("Recomputed hash from provided data:", recomputed);
    console.log("Match:", recomputed.toLowerCase() === record.dataHash.toLowerCase());
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
