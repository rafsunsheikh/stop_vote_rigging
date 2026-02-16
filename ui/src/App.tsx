import { useEffect, useMemo, useRef, useState } from "react";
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
const PIN_SERVER = import.meta.env.VITE_PIN_SERVER_URL || "/api/pin";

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

type FileRow = {
  name: string;
  cid: string;
  size: number;
  createdAt: string;
};

function App() {
  const [account, setAccount] = useState<string | null>(null);
  const [networkOk, setNetworkOk] = useState<boolean | null>(null);
  const [status, setStatus] = useState<string>("Idle");
  const [files, setFiles] = useState<FileRow[]>([]);
  const [search, setSearch] = useState("");
  const [dataInput, setDataInput] = useState("");
  const [cidInput, setCidInput] = useState("");
  const [verifyInput, setVerifyInput] = useState("");
  const [rehashInput, setRehashInput] = useState("");
  const [verified, setVerified] = useState<RecordView | null>(null);
  const [rehashMatch, setRehashMatch] = useState<boolean | null>(null);
  const [lastTx, setLastTx] = useState<string | null>(null);
  const [lastRecord, setLastRecord] = useState<{ id: string; dataHash: string; cid: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [tab, setTab] = useState<"upload" | "add" | "verify">("upload");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const reader = useMemo(() => {
    if (!RPC_URL || !CONTRACT_ADDRESS) return null;
    const provider = new JsonRpcProvider(RPC_URL);
    return new Contract(CONTRACT_ADDRESS, ABI, provider);
  }, []);

  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on?.("accountsChanged", (accs: string[]) => setAccount(accs?.[0] || null));
      window.ethereum.on?.("chainChanged", () => checkNetwork());
    }
    checkNetwork();
  }, []);

  const checkNetwork = async () => {
    if (!window.ethereum) {
      setNetworkOk(null);
      return;
    }
    try {
      const provider = new BrowserProvider(window.ethereum);
      const net = await provider.getNetwork();
      setNetworkOk(Number(net.chainId) === 84532);
    } catch {
      setNetworkOk(null);
    }
  };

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

  const handleUpload = async (file: File) => {
    if (file.size > 20 * 1024 * 1024) {
      setStatus("File too large (max 20MB)");
      return;
    }
    setUploading(true);
    setStatus("Uploading to Pinata...");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(PIN_SERVER, { method: "POST", body: form });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt);
      }
      const data = await res.json();
      const row: FileRow = {
        name: file.name,
        cid: data.cid,
        size: file.size,
        createdAt: new Date().toISOString(),
      };
      setFiles((prev) => [row, ...prev]);
      setCidInput(data.cid);
      setStatus(`Pinned to IPFS. CID: ${data.cid}`);
    } catch (err: any) {
      setStatus(err?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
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
      let parsed: any = null;
      try {
        const iface = contract.interface;
        parsed = receipt?.logs
          ?.map((log: any) => {
            try {
              return iface.parseLog(log);
            } catch {
              return null;
            }
          })
          .find((p: any) => p && p.name === "RecordStored");
      } catch {
        /* ignore */
      }
      setLastTx(receipt?.hash ?? tx.hash);
      if (parsed) {
        setLastRecord({
          id: parsed.args.id.toString(),
          dataHash: parsed.args.dataHash,
          cid: parsed.args.cid,
        });
        setStatus(`Stored! Tx: ${receipt?.hash ?? tx.hash}`);
      } else {
        setLastRecord({
          id: "-",
          dataHash: hash,
          cid: cidInput,
        });
        setStatus(`Stored (event not decoded). Tx: ${receipt?.hash ?? tx.hash}`);
      }
    } catch (err: any) {
      setStatus(err?.message ?? "Failed to add record");
      setLastTx(null);
      setLastRecord(null);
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

  const filtered = files.filter(
    (f) =>
      f.name.toLowerCase().includes(search.toLowerCase()) ||
      f.cid.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page">
      <div className="layout">
        <aside className="sidebar">
          <div className="sidebar-title">Workspace</div>
          <div className="sidebar-section">IPFS</div>
          <button className="side-btn active">Files</button>
          <button className="side-btn">Groups</button>
          <button className="side-btn">Gateways</button>
          <button className="side-btn">Analytics</button>
          <div className="sidebar-section">Developer</div>
          <button className="side-btn">API Keys</button>
          <button className="side-btn">Webhooks</button>
          <button className="side-btn">Access Controls</button>
        </aside>

        <main className="main">
          <div className="top-bar">
            <nav className="nav">
              <div className="brand">Stop Vote Rigging</div>
              <div className="nav-actions">
                <button
                  className={`tab ${tab === "upload" ? "active" : ""}`}
                  onClick={() => setTab("upload")}
                >
                  Upload File
                </button>
                <button
                  className={`tab ${tab === "add" ? "active" : ""}`}
                  onClick={() => setTab("add")}
                >
                  Add Record
                </button>
                <button
                  className={`tab ${tab === "verify" ? "active" : ""}`}
                  onClick={() => setTab("verify")}
                >
                  Verify Record
                </button>
              </div>
            </nav>
            <div className="wallet-float">
              <p className="label">Wallet</p>
              <button className="btn" onClick={connectWallet}>
                {account ? `Connected: ${account.slice(0, 6)}…${account.slice(-4)}` : "Connect Wallet"}
              </button>
              <p className="muted">Contract: {CONTRACT_ADDRESS ?? "set CONTRACT_ADDRESS"}</p>
              {networkOk === true && <p className="ok small">Network: Base Sepolia</p>}
              {networkOk === false && <p className="warn small">Wrong network: switch to Base Sepolia (84532)</p>}
              {networkOk === null && <p className="muted small">Network: unknown</p>}
            </div>
          </div>

          <header className="hero">
            <p className="eyebrow">PUBLIC & PERMANENT (BASE SEPOLIA)</p>
            <h1>Stop Vote Rigging — Proof UI</h1>
            <p className="lede">
              Store a hash + CID on-chain. Content lives on Pinata/IPFS; anyone can verify with the tx hash or
              record id.
            </p>
          </header>

          <section className="toolbar">
            <div className="input-row">
              <input
                className="search"
                placeholder="Search files and CIDs"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button
                className="add-btn"
                onClick={() => {
                  fileInputRef.current?.click();
                }}
              >
                + Add
              </button>
              <input
                ref={fileInputRef}
                type="file"
                style={{ display: "none" }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUpload(f);
                }}
              />
            </div>
          </section>

          <section className="table-card">
            <div className="table-header">
              <div className="col name">Name</div>
              <div className="col cid">CID</div>
              <div className="col size">Size</div>
              <div className="col date">Creation Date</div>
              <div className="col actions">Actions</div>
            </div>
            <div className="table-body">
              {filtered.map((f) => (
                <div className="row" key={f.cid}>
                  <div className="col name">{f.name}</div>
                  <div className="col cid">
                    <span className="mono">{f.cid.slice(0, 8)}...{f.cid.slice(-6)}</span>
                    <button
                      className="link-btn"
                      onClick={() => navigator.clipboard.writeText(f.cid)}
                    >
                      Copy
                    </button>
                  </div>
                  <div className="col size">{(f.size / 1024).toFixed(2)} KB</div>
                  <div className="col date">{new Date(f.createdAt).toLocaleDateString()}</div>
                  <div className="col actions">
                    <button
                      className="pill"
                      onClick={() => {
                        setCidInput(f.cid);
                        setTab("add");
                        setStatus(`CID prefilled from ${f.name}`);
                      }}
                    >
                      Use CID
                    </button>
                  </div>
                </div>
              ))}
              {filtered.length === 0 && <div className="empty">No files yet. Upload to get started.</div>}
            </div>
          </section>

          <section className="panel-area">
            {tab === "upload" && (
              <div className="card single">
                <h2>Upload to Pinata</h2>
                <p className="muted">
                  Upload a file to Pinata/IPFS. We’ll return a CID and pre-fill it on the Add page.
                </p>
                <div className="upload-row">
                  <input
                    type="file"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUpload(f);
                    }}
                  />
                  {uploading && <p className="muted small">Uploading...</p>}
                  {cidInput && (
                    <div className="result">
                      <p><strong>Latest CID:</strong> {cidInput}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === "add" && (
              <div className="card single">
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
                {lastRecord && (
                  <div className="result">
                    <p><strong>Record id:</strong> {lastRecord.id}</p>
                    <p><strong>dataHash:</strong> {lastRecord.dataHash}</p>
                    <p><strong>cid:</strong> {lastRecord.cid}</p>
                    {lastTx && (
                      <p>
                        <strong>tx:</strong>{" "}
                        <a href={`https://sepolia.basescan.org/tx/${lastTx}`} target="_blank" rel="noreferrer">
                          {lastTx}
                        </a>
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {tab === "verify" && (
              <div className="card single">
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
            )}
          </section>

          <footer className="status">
            <span className="label">Status</span> {status}
          </footer>
        </main>
      </div>
    </div>
  );
}

export default App;
