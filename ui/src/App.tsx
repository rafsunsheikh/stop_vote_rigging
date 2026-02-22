import { useEffect, useMemo, useRef, useState } from "react";
import { BrowserProvider, Contract, JsonRpcProvider } from "ethers";
import "./App.css";
import { supabase } from "./lib/supabase";
import { getDivisions, getDistricts, getConstituencies, getBooths } from "./data/locations";

declare global {
  interface Window {
    ethereum?: any;
  }
}

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS as string | undefined;
const RPC_URL =
  (import.meta.env.VITE_BASE_SEPOLIA_RPC_URL as string | undefined) ||
  (import.meta.env.VITE_RPC_URL as string | undefined);
// Pin server base (set VITE_PIN_SERVER_URL to host or host + /api).
const PIN_BASE = import.meta.env.VITE_PIN_SERVER_URL || "/api";
const PIN_FILE_URL = PIN_BASE.endsWith("/pin") ? PIN_BASE : `${PIN_BASE}/pin`;
const ADMIN_BASE = PIN_BASE.replace(/\/pin$/, "") + "/admin";
const PENDING_BASE = PIN_BASE.replace(/\/pin$/, "") + "/pending";

const ABI = [
  "function storeRecord(string data, string cid) external returns (uint256)",
  "function recordById(uint256 id) view returns (tuple(string data,string cid,uint64 createdAt,address signer))",
  "event RecordStored(uint256 indexed id, string data, string cid, address indexed signer, uint64 createdAt)",
];

type RecordView = {
  data: string;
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

const ROLE_OPTIONS = [
  "Pooling agents",
  "Presiding officer",
  "Returning officer",
  "District Commission Office",
  "District Election Commission Office",
  "Election Commission HQ",
];
const WRITE_ROLES = new Set(["Pooling agents", "Presiding officer"]);
const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL as string | undefined;

function App() {
  const [account, setAccount] = useState<string | null>(null);
  const [networkOk, setNetworkOk] = useState<boolean | null>(null);
  const [status, setStatus] = useState<string>("Idle");
  const [files, setFiles] = useState<FileRow[]>([]);
  const [search, setSearch] = useState("");
  // form fields for ballot data
  const [boothName, setBoothName] = useState("");
  const [officerName, setOfficerName] = useState("");
  const [totalVoters, setTotalVoters] = useState("");
  const [party1Name, setParty1Name] = useState("");
  const [party1Votes, setParty1Votes] = useState("");
  const [party2Name, setParty2Name] = useState("");
  const [party2Votes, setParty2Votes] = useState("");
  const [party3Name, setParty3Name] = useState("");
  const [party3Votes, setParty3Votes] = useState("");
  const [party4Name, setParty4Name] = useState("");
  const [party4Votes, setParty4Votes] = useState("");
  const [party5Name, setParty5Name] = useState("");
  const [party5Votes, setParty5Votes] = useState("");
  const [cidInput, setCidInput] = useState("");
  const [verifyInput, setVerifyInput] = useState("");
  const [verified, setVerified] = useState<RecordView | null>(null);
  const [lastTx, setLastTx] = useState<string | null>(null);
  const [lastRecord, setLastRecord] = useState<{ id: string; data: string; cid: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [tab, setTab] = useState<"upload" | "add" | "pending" | "verify" | "view" | "admin">("upload");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [viewTx, setViewTx] = useState("");
  const [viewResult, setViewResult] = useState<RecordView | null>(null);
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [userPassword2, setUserPassword2] = useState("");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signup");
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [userCategory, setUserCategory] = useState<string | null>(null);
  const [signupDivision, setSignupDivision] = useState("");
  const [signupDistrict, setSignupDistrict] = useState("");
  const [signupConstituency, setSignupConstituency] = useState("");
  const [signupBooth, setSignupBooth] = useState("");
  const [userApproved, setUserApproved] = useState<boolean>(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [organization, setOrganization] = useState("");
  const [adminPending, setAdminPending] = useState<any[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [pendingResults, setPendingResults] = useState<any[]>([]);
  const [pendingLoading, setPendingLoading] = useState(false);
  const [expectedAgents, setExpectedAgents] = useState("1");

  const rpcProvider = useMemo(() => {
    if (!RPC_URL) return null;
    return new JsonRpcProvider(RPC_URL);
  }, [RPC_URL]);

  const reader = useMemo(() => {
    if (!rpcProvider || !CONTRACT_ADDRESS) return null;
    return new Contract(CONTRACT_ADDRESS, ABI, rpcProvider);
  }, [rpcProvider]);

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

  const handleAuth = async () => {
    if (!supabase) {
      setStatus("Supabase env vars missing.");
      return;
    }
    if (!userEmail || !userPassword) {
      setStatus("Enter email and password");
      return;
    }
    if (authMode === "signup") {
      if (!userCategory) {
        setStatus("Select account category");
        return;
      }
      // location validation based on role level
      const lvl = locationLevel(userCategory);
      if (lvl === "district" && (!signupDivision || !signupDistrict)) {
        setStatus("Select division and district");
        return;
      }
      if (lvl === "constituency" && (!signupDivision || !signupDistrict || !signupConstituency)) {
        setStatus("Select division, district, and constituency");
        return;
      }
      if (lvl === "booth" && (!signupDivision || !signupDistrict || !signupConstituency || !signupBooth)) {
        setStatus("Select division, district, constituency, and polling booth");
        return;
      }
      if (!passwordStrong(userPassword)) {
        setStatus("Password too weak (8+ chars, upper, lower, number)");
        return;
      }
      if (userPassword !== userPassword2) {
        setStatus("Passwords do not match");
        return;
      }
    }
    setStatus(authMode === "signup" ? "Signing up..." : "Signing in...");
    try {
      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: userEmail,
          password: userPassword,
          options: {
            data: {
              category: userCategory,
              division: signupDivision || null,
              district: signupDistrict || null,
              constituency: signupConstituency || null,
              booth: signupBooth || null,
              fullName,
              phone,
              organization,
              approved: false,
            },
          },
        });
        if (error) throw error;
        setSessionEmail(data.user?.email || null);
        setStatus("Signup submitted. Await admin approval.");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: userEmail,
          password: userPassword,
        });
        if (error) throw error;
        setSessionEmail(data.session?.user.email || null);
        setSessionToken(data.session?.access_token || null);
        const meta = data.session?.user.user_metadata || {};
        setUserCategory(meta.category || null);
        setUserApproved(Boolean(meta.approved));
        setStatus("Signed in");
      }
    } catch (err: any) {
      setStatus(err.message || "Auth failed");
    }
  };

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSessionEmail(data.session?.user.email || null);
      setSessionToken(data.session?.access_token || null);
      const meta = data.session?.user.user_metadata || {};
      setUserCategory(meta.category || null);
      setUserApproved(Boolean(meta.approved));
      setSignupDivision(meta.division || "");
      setSignupDistrict(meta.district || "");
      setSignupConstituency(meta.constituency || "");
      setSignupBooth(meta.booth || "");
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionEmail(session?.user.email || null);
      setSessionToken(session?.access_token || null);
      const meta = session?.user.user_metadata || {};
      setUserCategory(meta.category || null);
      setUserApproved(Boolean(meta.approved));
      setSignupDivision(meta.division || "");
      setSignupDistrict(meta.district || "");
      setSignupConstituency(meta.constituency || "");
      setSignupBooth(meta.booth || "");
    });
    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const isAdmin = !!sessionEmail && ADMIN_EMAIL && sessionEmail.toLowerCase() === ADMIN_EMAIL.toLowerCase();
  const effectiveApproved = userApproved || isAdmin;
  const canWrite = !!sessionEmail && effectiveApproved && userCategory && WRITE_ROLES.has(userCategory);

  const passwordStrong = (pw: string) =>
    pw.length >= 8 && /[a-z]/.test(pw) && /[A-Z]/.test(pw) && /\d/.test(pw);

  const locationLevel = (role: string | null) => {
    if (!role) return "none";
    if (role === "Election Commission HQ") return "hq";
    if (role === "District Commission Office" || role === "District Election Commission Office") return "district";
    if (role === "Returning officer") return "constituency";
    if (role === "Pooling agents" || role === "Presiding officer") return "booth";
    return "none";
  };

  const level = locationLevel(userCategory);
  const districts = getDistricts(signupDivision);
  const constituencies = getConstituencies(signupDivision, signupDistrict);
  const booths = getBooths(signupConstituency);

  const fetchPending = async () => {
    let token = sessionToken;
    if (!token && supabase) {
      const { data } = await supabase.auth.getSession();
      token = data.session?.access_token || null;
      if (token) {
        setSessionToken(token);
        const meta = data.session?.user.user_metadata || {};
        setUserCategory(meta.category || null);
        setUserApproved(Boolean(meta.approved));
      }
    }
    if (!token) {
      setStatus("Missing admin session token; please sign in again.");
      return;
    }
    setAdminLoading(true);
    try {
      const res = await fetch(`${ADMIN_BASE}/pending-users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(await res.text());
      const json = await res.json();
      setAdminPending(json.pending || []);
      setStatus("Loaded pending users");
    } catch (err: any) {
      setStatus(err.message || "Failed to load pending");
    } finally {
      setAdminLoading(false);
    }
  };

  const decideUser = async (userId: string, approve: boolean) => {
    let token = sessionToken;
    if (!token && supabase) {
      const { data } = await supabase.auth.getSession();
      token = data.session?.access_token || null;
      if (token) setSessionToken(token);
    }
    if (!token) {
      setStatus("Missing admin session token; please sign in again.");
      return;
    }
    setStatus(approve ? "Approving..." : "Rejecting...");
    try {
      const res = await fetch(`${ADMIN_BASE}/approve`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId, approve }),
      });
      if (!res.ok) throw new Error(await res.text());
      await fetchPending();
      setStatus(approve ? "Approved" : "Rejected");
    } catch (err: any) {
      setStatus(err.message || "Action failed");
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
    if (!canWrite) {
      setStatus("You do not have write permission.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setStatus("File too large (max 20MB)");
      return;
    }
    setUploading(true);
    setStatus("Uploading to Pinata...");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(PIN_FILE_URL, { method: "POST", body: form });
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
    if (!canWrite) {
      setStatus("You do not have write permission.");
      return;
    }
    if (!cidInput) {
      setStatus("Provide CID (upload file first or paste CID)");
      return;
    }
    // Validate required fields (1-6)
    if (
      !boothName.trim() ||
      !officerName.trim() ||
      !totalVoters.trim() ||
      !party1Name.trim() ||
      !party1Votes.trim() ||
      !party2Name.trim() ||
      !party2Votes.trim() ||
      !party3Name.trim() ||
      !party3Votes.trim()
    ) {
      setStatus("Please fill required fields (1-6).");
      return;
    }
    const payload = buildPayload();
    if (!payload) {
      setStatus("Validation failed. Check numeric fields.");
      return;
    }
    const dataString = JSON.stringify(payload);
    // Presiding officer -> create pending; others cannot submit here.
    if (userCategory !== "Presiding officer") {
      setStatus("Only Presiding officers can submit results. Pooling agents should sign in Pending tab.");
      return;
    }
    let token = sessionToken;
    if (!token && supabase) {
      const { data } = await supabase.auth.getSession();
      token = data.session?.access_token || null;
    }
    if (!token) {
      setStatus("Missing session token; re-login.");
      return;
    }
    const expected = Number(expectedAgents);
    if (!Number.isFinite(expected) || expected <= 0) {
      setStatus("Expected agents must be a positive number.");
      return;
    }
    setStatus("Creating pending result...");
    try {
      const res = await fetch(`${PENDING_BASE}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          data: dataString,
          cid: cidInput,
          expectedAgents: expected,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      setStatus(`Pending created. Await ${expected} agent signatures.`);
      fetchPendingResults();
    } catch (err: any) {
      setStatus(err.message || "Failed to create pending");
    }
  };

  const fetchPendingResults = async () => {
    let token = sessionToken;
    if (!token && supabase) {
      const { data } = await supabase.auth.getSession();
      token = data.session?.access_token || null;
    }
    if (!token) return;
    setPendingLoading(true);
    try {
      const res = await fetch(`${PENDING_BASE}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(await res.text());
      const json = await res.json();
      setPendingResults(json.items || []);
      setStatus("Loaded pending results");
    } catch (err: any) {
      setStatus(err.message || "Failed to load pending results");
    } finally {
      setPendingLoading(false);
    }
  };

  const buildPayload = () => {
    const num = (v: string) => {
      const n = Number(v);
      return isFinite(n) ? n : NaN;
    };
    const total = num(totalVoters);
    const p1v = num(party1Votes);
    const p2v = num(party2Votes);
    const p3v = num(party3Votes);
    const p4v = party4Votes ? num(party4Votes) : null;
    const p5v = party5Votes ? num(party5Votes) : null;
    if ([total, p1v, p2v, p3v].some((n) => isNaN(n))) return null;
    const parties = [
      { name: party1Name.trim(), votes: p1v },
      { name: party2Name.trim(), votes: p2v },
      { name: party3Name.trim(), votes: p3v },
    ];
    if (party4Name.trim() && p4v !== null && !isNaN(p4v)) {
      parties.push({ name: party4Name.trim(), votes: p4v });
    }
    if (party5Name.trim() && p5v !== null && !isNaN(p5v)) {
      parties.push({ name: party5Name.trim(), votes: p5v });
    }
    return {
      boothName: boothName.trim(),
      officerName: officerName.trim(),
      totalVoters: total,
      parties,
      timestamp: new Date().toISOString(),
    };
  };

  const handleVerify = async () => {
    if (!reader) {
      setStatus("Set CONTRACT_ADDRESS and RPC in .env");
      return;
    }
    if (!verifyInput) {
      setStatus("Enter record id");
      return;
    }
    setStatus("Reading...");
    try {
      const id = Number(verifyInput);
      const rec = await reader.recordById(id);
      setVerified({
        data: rec.data,
        cid: rec.cid,
        createdAt: Number(rec.createdAt),
        signer: rec.signer,
      });
      setStatus("Verified");
    } catch (err: any) {
      setStatus(err?.message ?? "Verify failed");
      setVerified(null);
    }
  };

  const filtered = files.filter(
    (f) =>
      f.name.toLowerCase().includes(search.toLowerCase()) ||
      f.cid.toLowerCase().includes(search.toLowerCase())
  );

  // ---- Auth-only landing ----
  if (!sessionEmail || (!effectiveApproved)) {
    return (
      <div className="page auth-only">
        <div className="auth-center card">
          <h1>Stop Vote Rigging — Login / Signup</h1>
          <p className="muted">Access is gated by admin approval. Choose your category and sign up.</p>
          <div className="auth-toggle">
            <button className={`pill ${authMode === "signup" ? "active" : ""}`} onClick={() => setAuthMode("signup")}>
              Sign Up
            </button>
            <button className={`pill ${authMode === "signin" ? "active" : ""}`} onClick={() => setAuthMode("signin")}>
              Sign In
            </button>
          </div>
          <input className="auth-input" placeholder="Email" value={userEmail} onChange={(e) => setUserEmail(e.target.value)} />
          <input
            className="auth-input"
            type="password"
            placeholder="Password"
            value={userPassword}
            onChange={(e) => setUserPassword(e.target.value)}
          />
          {authMode === "signup" && (
            <>
              <input
                className="auth-input"
                type="password"
                placeholder="Confirm password"
                value={userPassword2}
                onChange={(e) => setUserPassword2(e.target.value)}
              />
              <select className="auth-input" value={userCategory || ""} onChange={(e) => {
                setUserCategory(e.target.value);
                setSignupDivision("");
                setSignupDistrict("");
                setSignupConstituency("");
                setSignupBooth("");
              }}>
                <option value="">Select account category</option>
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <input className="auth-input" placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              <input className="auth-input" placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              <input
                className="auth-input"
                placeholder="Organization / Office"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
              />
              {["district", "constituency", "booth"].includes(level) && (
                <select
                  className="auth-input"
                  value={signupDivision}
                  onChange={(e) => {
                    setSignupDivision(e.target.value);
                    setSignupDistrict("");
                    setSignupConstituency("");
                    setSignupBooth("");
                  }}
                >
                  <option value="">Select division</option>
                  {getDivisions().map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              )}
              {["district", "constituency", "booth"].includes(level) && (
                <select
                  className="auth-input"
                  value={signupDistrict}
                  onChange={(e) => {
                    setSignupDistrict(e.target.value);
                    setSignupConstituency("");
                    setSignupBooth("");
                  }}
                  disabled={!signupDivision}
                >
                  <option value="">Select district</option>
                  {districts.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              )}
              {["constituency", "booth"].includes(level) && (
                <select
                  className="auth-input"
                  value={signupConstituency}
                  onChange={(e) => {
                    setSignupConstituency(e.target.value);
                    setSignupBooth("");
                  }}
                  disabled={!signupDistrict}
                >
                  <option value="">Select constituency</option>
                  {constituencies.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}
              {["booth"].includes(level) && (
                <select
                  className="auth-input"
                  value={signupBooth}
                  onChange={(e) => setSignupBooth(e.target.value)}
                  disabled={!signupConstituency}
                >
                  <option value="">Select polling booth</option>
                  {booths.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              )}
              <p className="muted small">
                Roles with write permission: Pooling agents, Presiding officer. Others get read-only access once approved.
              </p>
            </>
          )}
          <button className="btn primary" onClick={handleAuth}>
            {authMode === "signup" ? "Create account" : "Sign in"}
          </button>
          <p className="status-line">
            Status: {status} {effectiveApproved ? "" : "(waiting for approval)"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="layout">
        <aside className="sidebar">
          <div className="sidebar-title">Workspace</div>
          <div className="sidebar-section">Account</div>
          <div className="card auth-card">
            {sessionEmail ? (
              <>
                <p className="muted small">Signed in as</p>
                <p className="eyebrow">{sessionEmail}</p>
                <button
                  className="btn"
                  onClick={async () => {
                    await supabase?.auth.signOut();
                    setSessionEmail(null);
                    setStatus("Signed out");
                  }}
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <div className="auth-toggle">
                  <button
                    className={`pill ${authMode === "signup" ? "active" : ""}`}
                    onClick={() => setAuthMode("signup")}
                  >
                    Sign Up
                  </button>
                  <button
                    className={`pill ${authMode === "signin" ? "active" : ""}`}
                    onClick={() => setAuthMode("signin")}
                  >
                    Sign In
                  </button>
                </div>
                <input
                  className="auth-input"
                  placeholder="Email"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                />
                <input
                  className="auth-input"
                  type="password"
                  placeholder="Password"
                  value={userPassword}
                  onChange={(e) => setUserPassword(e.target.value)}
                />
                <button className="btn" onClick={handleAuth}>
                  {authMode === "signup" ? "Create account" : "Sign in"}
                </button>
              </>
            )}
          </div>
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
                {canWrite && (
                  <>
                {canWrite && (
                  <button
                    className={`tab ${tab === "upload" ? "active" : ""}`}
                    onClick={() => setTab("upload")}
                  >
                    Upload File
                  </button>
                )}
                {canWrite && (
                  <button
                    className={`tab ${tab === "add" ? "active" : ""}`}
                    onClick={() => setTab("add")}
                  >
                    Add Record
                  </button>
                )}
                <button
                  className={`tab ${tab === "pending" ? "active" : ""}`}
                  onClick={() => {
                    fetchPendingResults();
                    setTab("pending");
                  }}
                >
                  Pending
                </button>
                  </>
                )}
                <button
                  className={`tab ${tab === "verify" ? "active" : ""}`}
                  onClick={() => setTab("verify")}
                >
                  Verify Record
                </button>
                <button
                  className={`tab ${tab === "view" ? "active" : ""}`}
                  onClick={() => setTab("view")}
                >
                  View by Tx
                </button>
                {isAdmin && (
                  <button
                    className={`tab ${tab === "admin" ? "active" : ""}`}
                    onClick={() => {
                      setTab("admin");
                      fetchPending();
                    }}
                  >
                    Admin
                  </button>
                )}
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
              Store public data + CID on-chain. Content lives on Pinata/IPFS; anyone can verify with the tx hash or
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
                disabled={!canWrite}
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
                    {canWrite ? (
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
                    ) : (
                      <span className="muted small">Read only</span>
                    )}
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

            {tab === "add" && canWrite && (
          <div className="card single">
            <h2>Add Record</h2>
            <div className="form-grid">
              <div>
                <label className="label">1) Name of the Polling Booth *</label>
                <input value={boothName} onChange={(e) => setBoothName(e.target.value)} />
              </div>
              <div>
                <label className="label">2) Name of the Polling Officer *</label>
                <input value={officerName} onChange={(e) => setOfficerName(e.target.value)} />
              </div>
              <div>
                <label className="label">3) Total number of voters *</label>
                <input value={totalVoters} onChange={(e) => setTotalVoters(e.target.value)} />
              </div>
              <div>
                <label className="label">4) Party 1 name *</label>
                <input value={party1Name} onChange={(e) => setParty1Name(e.target.value)} />
              </div>
              <div>
                <label className="label">Party 1 votes *</label>
                <input value={party1Votes} onChange={(e) => setParty1Votes(e.target.value)} />
              </div>
              <div>
                <label className="label">5) Party 2 name *</label>
                <input value={party2Name} onChange={(e) => setParty2Name(e.target.value)} />
              </div>
              <div>
                <label className="label">Party 2 votes *</label>
                <input value={party2Votes} onChange={(e) => setParty2Votes(e.target.value)} />
              </div>
              <div>
                <label className="label">6) Party 3 name *</label>
                <input value={party3Name} onChange={(e) => setParty3Name(e.target.value)} />
              </div>
              <div>
                <label className="label">Party 3 votes *</label>
                <input value={party3Votes} onChange={(e) => setParty3Votes(e.target.value)} />
              </div>
              <div>
                <label className="label">7) Party 4 name (optional)</label>
                <input value={party4Name} onChange={(e) => setParty4Name(e.target.value)} />
              </div>
              <div>
                <label className="label">Party 4 votes (optional)</label>
                <input value={party4Votes} onChange={(e) => setParty4Votes(e.target.value)} />
              </div>
              <div>
                <label className="label">8) Party 5 name (optional)</label>
                <input value={party5Name} onChange={(e) => setParty5Name(e.target.value)} />
              </div>
              <div>
                <label className="label">Party 5 votes (optional)</label>
                <input value={party5Votes} onChange={(e) => setParty5Votes(e.target.value)} />
              </div>
            </div>
            <label className="label">CID (from upload or paste) *</label>
            <input
              value={cidInput}
              onChange={(e) => setCidInput(e.target.value)}
              placeholder="bafy..."
            />
            {userCategory === "Presiding officer" && (
              <>
                <label className="label">Expected pooling agents to sign</label>
                <input
                  value={expectedAgents}
                  onChange={(e) => setExpectedAgents(e.target.value)}
                  placeholder="e.g., 2"
                />
                <p className="hint">Result will stay pending until this many agents sign it.</p>
              </>
            )}
            <button className="btn primary" onClick={handleAdd}>
              {userCategory === "Presiding officer" ? "Submit pending result" : "Submit"}
                </button>
                <p className="hint">Warning: data is public and immutable.</p>
                {lastRecord && (
                  <div className="result">
                    <p><strong>Record id:</strong> {lastRecord.id}</p>
                    <p><strong>data:</strong></p>
                    <pre className="mono block">{lastRecord.data}</pre>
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

            {tab === "pending" && (
              <div className="card single">
                <h2>Pending results</h2>
                <button className="btn" onClick={fetchPendingResults} disabled={pendingLoading}>
                  {pendingLoading ? "Loading..." : "Refresh"}
                </button>
                {pendingResults.length === 0 && <p className="muted">No pending entries.</p>}
                {pendingResults.map((p) => {
                  const signed = p.signed_agents?.length || 0;
                  const expected = p.expected_agents || 0;
                  const canSign =
                    userCategory === "Pooling agents" &&
                    signupBooth &&
                    p.booth === signupBooth &&
                    !(p.signed_agents || []).includes(sessionEmail);
                  const canFinalize =
                    userCategory === "Presiding officer" &&
                    p.presiding_email === sessionEmail &&
                    signed >= expected &&
                    !p.tx_hash;
                  return (
                    <div key={p.id} className="row pending-row">
                      <div className="col">
                        <p><strong>Booth:</strong> {p.booth}</p>
                        <p className="muted small">{[p.division, p.district, p.constituency].filter(Boolean).join(" › ")}</p>
                        <p><strong>CID:</strong> {p.cid}</p>
                        <p><strong>Progress:</strong> {signed}/{expected} signatures</p>
                        {p.tx_hash && (
                          <p><strong>Tx:</strong> <a target="_blank" rel="noreferrer" href={`https://sepolia.basescan.org/tx/${p.tx_hash}`}>{p.tx_hash}</a></p>
                        )}
                      </div>
                      <div className="actions">
                        {canSign && (
                          <button
                            className="pill ok"
                            onClick={async () => {
                              let token = sessionToken;
                              if (!token && supabase) {
                                const { data } = await supabase.auth.getSession();
                                token = data.session?.access_token || null;
                              }
                              if (!token) {
                                setStatus("Missing session token; re-login.");
                                return;
                              }
                              setStatus("Signing pending result...");
                              try {
                                const res = await fetch(`${PENDING_BASE}/sign`, {
                                  method: "POST",
                                  headers: {
                                    Authorization: `Bearer ${token}`,
                                    "Content-Type": "application/json",
                                  },
                                  body: JSON.stringify({ id: p.id }),
                                });
                                if (!res.ok) throw new Error(await res.text());
                                setStatus("Signed.");
                                fetchPendingResults();
                              } catch (err: any) {
                                setStatus(err.message || "Failed to sign");
                              }
                            }}
                          >
                            Sign
                          </button>
                        )}
                        {canFinalize && (
                          <button
                            className="pill ok"
                            onClick={async () => {
                              if (!CONTRACT_ADDRESS || !RPC_URL) {
                                setStatus("Set CONTRACT_ADDRESS and RPC in .env");
                                return;
                              }
                              if (!window.ethereum) {
                                setStatus("No wallet detected");
                                return;
                              }
                              setStatus("Finalizing on-chain...");
                              try {
                                const provider = new BrowserProvider(window.ethereum);
                                const signer = await provider.getSigner();
                                const contract = new Contract(CONTRACT_ADDRESS, ABI, signer);
                        const tx = await contract.storeRecord(p.data, p.cid);
                        const receipt = await tx.wait();
                        setLastTx(receipt?.hash ?? tx.hash);
                        setLastRecord({ id: "-", data: p.data, cid: p.cid });
                        let token = sessionToken;
                                if (!token && supabase) {
                                  const { data } = await supabase.auth.getSession();
                                  token = data.session?.access_token || null;
                                }
                                if (token) {
                                  await fetch(`${PENDING_BASE}/finalize`, {
                                    method: "POST",
                                    headers: {
                                      Authorization: `Bearer ${token}`,
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({ id: p.id, txHash: receipt?.hash ?? tx.hash }),
                                  });
                                }
                                setStatus(`Stored! Tx: ${receipt?.hash ?? tx.hash}`);
                                fetchPendingResults();
                              } catch (err: any) {
                                setStatus(err.message || "Finalize failed");
                              }
                            }}
                          >
                            Finalize on-chain
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === "verify" && (
              <div className="card single">
                <h2>Verify</h2>
                <label className="label">Record id</label>
                <input
                  value={verifyInput}
                  onChange={(e) => setVerifyInput(e.target.value)}
                  placeholder="e.g., 2"
                />
                <button className="btn primary" onClick={handleVerify}>
                  Verify record
                </button>
                {verified && (
                  <div className="result">
                    <p><strong>data:</strong></p>
                    <pre className="mono block">{verified.data}</pre>
                    <p><strong>cid:</strong> {verified.cid}</p>
                    <p><strong>signer:</strong> {verified.signer}</p>
                    <p><strong>createdAt:</strong> {new Date(verified.createdAt * 1000).toISOString()}</p>
                    <p>
                      <strong>IPFS link:</strong>{" "}
                      <a href={`https://ipfs.io/ipfs/${verified.cid}`} target="_blank" rel="noreferrer">
                        https://ipfs.io/ipfs/{verified.cid}
                      </a>
                    </p>
                  </div>
                )}
              </div>
            )}

            {tab === "view" && (
              <div className="card single">
                <h2>View Record by Tx</h2>
                <label className="label">Transaction hash</label>
                <input
                  value={viewTx}
                  onChange={(e) => setViewTx(e.target.value)}
                  placeholder="0x..."
                />
                <button
                  className="btn primary"
                  onClick={async () => {
                    if (!reader || !rpcProvider) {
                      setStatus("Set RPC and contract address");
                      return;
                    }
                    if (!viewTx || !viewTx.startsWith("0x")) {
                      setStatus("Enter a valid tx hash");
                      return;
                    }
                    setStatus("Fetching tx...");
                    try {
                      const receipt = await rpcProvider.getTransactionReceipt(viewTx);
                      if (!receipt) throw new Error("Tx not found or not yet mined");
                      const iface = reader.interface;
                      const parsed = receipt.logs
                        .map((log) => {
                          try {
                            return iface.parseLog(log);
                          } catch {
                            return null;
                          }
                        })
                        .find((p) => p && p.name === "RecordStored");
                      if (!parsed) throw new Error("No RecordStored event in this tx");
                      const data = parsed.args.data as string;
                      const cid = parsed.args.cid as string;
                      const signer = parsed.args.signer as string;
                      const createdAt = Number(parsed.args.createdAt);
                      setViewResult({
                        data,
                        cid,
                        signer,
                        createdAt,
                      });
                      setStatus("Tx loaded");
                    } catch (err: any) {
                      setStatus(err?.message || "Failed to read tx");
                      setViewResult(null);
                    }
                  }}
                >
                  Fetch
                </button>
                {viewResult && (
                  <div className="result">
                    <p><strong>Data (plaintext):</strong></p>
                    <pre className="mono block">
                      {(() => {
                        try {
                          return JSON.stringify(JSON.parse(viewResult.data), null, 2);
                        } catch {
                          return viewResult.data;
                        }
                      })()}
                    </pre>
                    <p><strong>CID:</strong> {viewResult.cid}</p>
                    <p>
                      <strong>IPFS link:</strong>{" "}
                      <a href={`https://ipfs.io/ipfs/${viewResult.cid}`} target="_blank" rel="noreferrer">
                        https://ipfs.io/ipfs/{viewResult.cid}
                      </a>
                    </p>
                    <p><strong>Signer:</strong> {viewResult.signer}</p>
                    <p><strong>Timestamp:</strong> {new Date(viewResult.createdAt * 1000).toISOString()}</p>
                  </div>
                )}
              </div>
            )}

            {tab === "admin" && isAdmin && (
              <div className="card single">
                <h2>Admin — Pending approvals</h2>
                <button className="btn" onClick={fetchPending} disabled={adminLoading}>
                  {adminLoading ? "Loading..." : "Refresh"}
                </button>
            {adminPending.length === 0 && <p className="muted">No pending users.</p>}
            {adminPending.map((u) => (
              <div key={u.id} className="row admin-row">
                <div>
                  <p><strong>{u.email}</strong></p>
                  <p className="muted small">{u.category}</p>
                  <p className="muted small">{u.fullName || ""} {u.phone ? `· ${u.phone}` : ""}</p>
                  <p className="muted small">
                    {[u.division, u.district, u.constituency, u.booth].filter(Boolean).join(" › ")}
                  </p>
                </div>
                <div className="actions">
                  <button className="pill ok" onClick={() => decideUser(u.id, true)}>Approve</button>
                  <button className="pill warn" onClick={() => decideUser(u.id, false)}>Reject</button>
                </div>
                  </div>
                ))}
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
