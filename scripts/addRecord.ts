import { ethers } from "ethers";
import * as fs from "fs";
import * as path from "path";
import dotenv from "dotenv";

dotenv.config();

const RPC_URL =
  process.env.NEXT_PUBLIC_RPC_URL ||
  process.env.BASE_SEPOLIA_RPC_URL ||
  process.env.ARBITRUM_SEPOLIA_RPC_URL ||
  process.env.SEPOLIA_RPC_URL ||
  process.env.POLYGON_AMOY_RPC_URL;

const PRIVATE_KEY = process.env.PRIVATE_KEY;
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;

function readPayload(): string {
  const arg = process.argv[2];
  const data = process.env.RECORD_DATA || arg;
  if (!data) {
    throw new Error("Provide RECORD_DATA env or first CLI arg with plaintext to hash.");
  }
  // If it is a path to a file, load it; otherwise treat as literal string
  if (fs.existsSync(data) && fs.statSync(data).isFile()) {
    return fs.readFileSync(data, "utf8");
  }
  return data;
}

function readCid(): string {
  const cid = process.env.RECORD_CID || process.argv[3];
  if (!cid) {
    throw new Error("Provide RECORD_CID env or second CLI arg (Arweave/IPFS CID).");
  }
  return cid;
}

async function main() {
  if (!RPC_URL) throw new Error("Set RPC URL in env (e.g., BASE_SEPOLIA_RPC_URL).");
  if (!PRIVATE_KEY) throw new Error("Set PRIVATE_KEY in env.");
  if (!CONTRACT_ADDRESS) throw new Error("Set CONTRACT_ADDRESS in env.");

  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
  const payload = readPayload();
  const cid = readCid();

  const dataHash = ethers.keccak256(ethers.toUtf8Bytes(payload));
  const abi = [
    "function storeRecord(bytes32 hash, string cid) external returns (uint256)",
    "event RecordStored(uint256 indexed id, bytes32 indexed dataHash, string cid, address indexed signer, uint64 createdAt)",
  ];
  const contract = new ethers.Contract(CONTRACT_ADDRESS, abi, wallet);

  const tx = await contract.storeRecord(dataHash, cid);
  const receipt = await tx.wait();
  const event = receipt?.logs
    ?.map((log: any) => {
      try {
        return contract.interface.parseLog(log);
      } catch {
        return null;
      }
    })
    .find(Boolean);

  console.log("Payload hash:", dataHash);
  console.log("CID:", cid);
  console.log("Tx hash:", receipt?.hash ?? receipt?.transactionHash);
  console.log("Block number:", receipt?.blockNumber);
  if (event) {
    console.log("Stored record id:", event.args.id.toString());
    console.log("Signer:", event.args.signer);
    console.log("Timestamp:", event.args.createdAt.toString());
  } else {
    console.warn("RecordStored event not parsed; check explorer with tx hash above.");
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
