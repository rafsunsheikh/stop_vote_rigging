import { useEffect, useMemo, useState } from "react";
import { BrowserProvider, Contract, JsonRpcProvider, keccak256, toUtf8Bytes } from "ethers";
import "./App.css";

declare global {
  interface Window {
    ethereum?: any;
  }
}

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS as string | undefined;
const RPC_URL =
  (import.meta.env.VITE_BASE_SEPOLIA_RPC_URL as string | undefined) ||
  (import.meta.env.VITE_RPC_URL as string | undefined);

const ABI = [
  "function storeRecord(bytes32 hash, string cid) external returns (uint256)",
  "function recordById(uint256 id) view returns (tuple(bytes32 dataHash,string cid,uint64 createdAt,address signer))",
  "function getRecord(bytes32 hash) view returns (tuple(bytes32 dataHash,string cid,uint64 createdAt,address signer))",
  "event RecordStored(uint256 indexed id, bytes32 indexed dataHash, string cid, address indexed signer, uint64 createdAt)",
];

type RecordView = {
  dataHash: string;
  cid: string;
  createdAt: number;
  signer: string;
};

function App() {
  const [account, setAccount] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("Idle");
  const [dataInput, setDataInput] = useState<string>("");
  const [cidInput, setCidInput] = useState<string>("");
  const [verifyInput, setVerifyInput] = useState<string>("");
  const [rehashInput, setRehashInput] = useState<string>("");
  const [verified, setVerified] = useState<RecordView | null>(null);
  const [rehashMatch, setRehashMatch] = useState<boolean | null>(null);

  const reader = useMemo(() => {
    if (!RPC_URL || !CONTRACT_ADDRESS) return null;
    const provider = new JsonRpcProvider(RPC_URL);
    return new Contract(CONTRACT_ADDRESS, ABI, provider);
  }, []);

  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on?.("accountsChanged", (accs: string[]) => setAccount(accs?.[0] || null));
    }
  }, []);

  const connectWallet = async () => {
    if (!window.ethereum) {
      setStatus("No wallet detected (install MetaMask).");
      return;
    }
    const provider = new BrowserProvider(window.ethereum);
    const accs = await provider.send("eth_requestAccounts", []);
    setAccount(accs[0]);
    setStatus("Wallet connected");
  };

  const handleAdd = async () => {
    if (!CONTRACT_ADDRESS || !RPC_URL) {
      setStatus("Set CONTRACT_ADDRESS and RPC in .env");
      return;
    }
    if (!cidInput || !dataInput) {
      setStatus("Provide both data and CID");
      return;
    }
    if (!window.ethereum) {
      setStatus("No wallet detected");
      return;
    }
    setStatus("Sending transaction...");
    try {
      const hash = keccak256(toUtf8Bytes(dataInput));
      const provider = new BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new Contract(CONTRACT_ADDRESS, ABI, signer);
      const tx = await contract.storeRecord(hash, cidInput);
      const receipt = await tx.wait();
      setStatus(`Stored! Tx: ${receipt?.hash ?? tx.hash}`);
    } catch (err: any) {
      setStatus(err?.message ?? "Failed to add record");
    }
  };

  const handleVerify = async () => {
    if (!reader) {
      setStatus("Set CONTRACT_ADDRESS and RPC in .env");
      return;
    }
    if (!verifyInput) {
      setStatus("Enter record id or hash");
      return;
    }
    setStatus("Reading...");
    try {
      let rec: RecordView;
      if (verifyInput.startsWith("0x") && verifyInput.length === 66) {
        rec = await reader.getRecord(verifyInput);
      } else {
        const id = Number(verifyInput);
        rec = await reader.recordById(id);
      }
      setVerified({
        dataHash: rec.dataHash,
        cid: rec.cid,
        createdAt: Number(rec.createdAt),
        signer: rec.signer,
      });
      if (rehashInput) {
        const h = keccak256(toUtf8Bytes(rehashInput));
        setRehashMatch(h.toLowerCase() === rec.dataHash.toLowerCase());
      } else {
        setRehashMatch(null);
      }
      setStatus("Verified");
    } catch (err: any) {
      setStatus(err?.message ?? "Verify failed");
      setVerified(null);
      setRehashMatch(null);
    }
  };

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">Public & permanent (Base Sepolia)</p>
          <h1>Stop Vote Rigging — Proof UI</h1>
          <p className="lede">
            Store a hash + CID on-chain. Content lives on Pinata/IPFS; anyone can verify with the tx hash or
            record id.
          </p>
        </div>
        <div className="card compact">
          <p className="label">Wallet</p>
          <button className="btn" onClick={connectWallet}>
            {account ? `Connected: ${account.slice(0, 6)}…${account.slice(-4)}` : "Connect Wallet"}
          </button>
          <p className="muted">Contract: {CONTRACT_ADDRESS ?? "set CONTRACT_ADDRESS"}</p>
        </div>
      </header>

      <section className="grid">
        <div className="card">
          <h2>Add Record</h2>
          <label className="label">Data (plain text)</label>
          <textarea
            value={dataInput}
            onChange={(e) => setDataInput(e.target.value)}
            placeholder="Paste the content you pinned to IPFS via Pinata"
            rows={4}
          />
          <label className="label">CID</label>
          <input
            value={cidInput}
            onChange={(e) => setCidInput(e.target.value)}
            placeholder="bafy..."
          />
          <button className="btn primary" onClick={handleAdd}>
            Store hash + CID on-chain
          </button>
          <p className="hint">Warning: data is public and immutable.</p>
        </div>

        <div className="card">
          <h2>Verify</h2>
          <label className="label">Record id or data hash (0x...)</label>
          <input
            value={verifyInput}
            onChange={(e) => setVerifyInput(e.target.value)}
            placeholder="e.g., 2 or 0xf3...ab21"
          />
          <label className="label">Optional: paste original data to re-hash</label>
          <textarea
            value={rehashInput}
            onChange={(e) => setRehashInput(e.target.value)}
            rows={3}
            placeholder="Original content to confirm integrity"
          />
          <button className="btn primary" onClick={handleVerify}>
            Verify record
          </button>
          {verified && (
            <div className="result">
              <p><strong>dataHash:</strong> {verified.dataHash}</p>
              <p><strong>cid:</strong> {verified.cid}</p>
              <p><strong>signer:</strong> {verified.signer}</p>
              <p><strong>createdAt:</strong> {new Date(verified.createdAt * 1000).toISOString()}</p>
              {rehashMatch !== null && (
                <p className={rehashMatch ? "ok" : "warn"}>
                  Re-hash match: {rehashMatch ? "yes" : "no"}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      <footer className="status">
        <span className="label">Status</span> {status}
      </footer>
    </div>
  );
}

export default App;
