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

async function main() {
  if (!RPC_URL) throw new Error("Set RPC URL in env (e.g., BASE_SEPOLIA_RPC_URL).");
  if (!PRIVATE_KEY) throw new Error("Set PRIVATE_KEY in env.");
  if (!CONTRACT_ADDRESS) throw new Error("Set CONTRACT_ADDRESS in env.");

  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
  const rawData = process.env.RECORD_DATA || process.argv[2];
  const cid = process.env.RECORD_CID || process.argv[3];
  if (!rawData) throw new Error("Provide RECORD_DATA env or first CLI arg (plaintext or filepath).");
  if (!cid) throw new Error("Provide RECORD_CID env or second CLI arg (Arweave/IPFS CID).");
  const dataString =
    fs.existsSync(rawData) && fs.statSync(rawData).isFile()
      ? fs.readFileSync(rawData, "utf8")
      : rawData;

  const abi = [
    "function storeRecord(string data, string cid) external returns (uint256)",
    "event RecordStored(uint256 indexed id, string data, string cid, address indexed signer, uint64 createdAt)",
  ];
  const contract = new ethers.Contract(CONTRACT_ADDRESS, abi, wallet);

  const tx = await contract.storeRecord(dataString, cid);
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

  console.log("Payload:", dataString);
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
