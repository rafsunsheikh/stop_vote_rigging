import { useEffect, useMemo, useRef, useState } from "react";
import { BrowserProvider, Contract, JsonRpcProvider } from "ethers";
import "./App.css";
import { supabase } from "./lib/supabase";
import { getDivisions, getDistricts, getConstituencies, getBooths } from "./data/locations";
import { fetchApproved } from "./lib/api";

declare global {
  interface Window {
    ethereum?: any;
  }
}

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS as string | undefined;
const RPC_URL =
  (import.meta.env.VITE_SEPOLIA_RPC_URL as string | undefined) ||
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

const ROLE_OPTIONS = [
  "Pooling agents",
  "Presiding officer",
  "Returning officer",
  "District Commission Office",
  "District Election Commission Office",
  "EC Office HQ",
  "Visitor",
];
const WRITE_ROLES = new Set(["Pooling agents", "Presiding officer"]);
const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL as string | undefined;

function App() {
  const [account, setAccount] = useState<string | null>(null);
  const [networkOk, setNetworkOk] = useState<boolean | null>(null);
  const [status, setStatus] = useState<string>("Idle");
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
const [tab, setTab] = useState<"upload" | "add" | "pending" | "verify" | "view" | "admin" | "local" | "all" | "summary" | "accountsPending" | "accountsApproved" | "parties" | "txlist">("pending");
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
const [adminApprovedList, setAdminApprovedList] = useState<any[]>([]);
const [pendingResults, setPendingResults] = useState<any[]>([]);
const [pendingLoading, setPendingLoading] = useState(false);
const [expectedAgents, setExpectedAgents] = useState("1");
const [sidebarOpen, setSidebarOpen] = useState(true);
const [userMenuOpen, setUserMenuOpen] = useState(false);
const [walletMenuOpen, setWalletMenuOpen] = useState(false);
const [allDivision, setAllDivision] = useState("");
const [allDistrict, setAllDistrict] = useState("");
const [allConstituency, setAllConstituency] = useState("");
const [allBooth, setAllBooth] = useState("");
const [allRecords, setAllRecords] = useState<any[]>([]);
const [filteredRecords, setFilteredRecords] = useState<any[]>([]);
const [selectedRecord, setSelectedRecord] = useState<any | null>(null);
const [approvedCache, setApprovedCache] = useState<any[] | null>(null);
const [recordsLoading, setRecordsLoading] = useState(false);
const [localRecords, setLocalRecords] = useState<any[]>([]);
const [selectedLocalRecord, setSelectedLocalRecord] = useState<any | null>(null);
const [localDivision, setLocalDivision] = useState("");
const [localDistrict, setLocalDistrict] = useState("");
const [localConstituency, setLocalConstituency] = useState("");
const [localBooth, setLocalBooth] = useState("");
const [summaryDivision, setSummaryDivision] = useState("");
const [summaryDistrict, setSummaryDistrict] = useState("");
const [summaryConstituency, setSummaryConstituency] = useState("");
const [summaryBooth, setSummaryBooth] = useState("");
const [formDivision, setFormDivision] = useState("");
const [formDistrict, setFormDistrict] = useState("");
const [formConstituency, setFormConstituency] = useState("");
// Political party management (admin)
const [partyName, setPartyName] = useState("");
const [partyAcronym, setPartyAcronym] = useState("");
const [partySymbol, setPartySymbol] = useState("");
const [partyList, setPartyList] = useState<{ id: string; name: string; acronym: string; symbol_description: string }[]>([]);
const [assignDivision, setAssignDivision] = useState("");
const [assignDistrict, setAssignDistrict] = useState("");
const [assignConstituency, setAssignConstituency] = useState("");
const [assignSelectedParty, setAssignSelectedParty] = useState("");
const [assignParties, setAssignParties] = useState<string[]>([]); // party ids
const [partyAssignments, setPartyAssignments] =
  useState<{ id: string; division: string; district: string; constituency: string; party_ids: string[] }[]>([]);
const partyMap = useMemo(() => {
  const m = new Map<string, { id: string; name: string; acronym: string; symbol_description: string }>();
  partyList.forEach((p) => m.set(p.id, p));
  return m;
}, [partyList]);
const [assignedPartyNames, setAssignedPartyNames] = useState<string[]>([]);

  const summaryFiltered = useMemo(() => {
    const filtered = allRecords.filter((r) => {
      const divOk = !summaryDivision || r.division === summaryDivision;
      const distOk = !summaryDistrict || r.district === summaryDistrict;
      const consOk = !summaryConstituency || r.constituency === summaryConstituency;
      const boothOk = !summaryBooth || r.booth === summaryBooth;
      return divOk && distOk && consOk && boothOk;
    });
    const totalVoters = filtered.reduce((s, r) => s + (Number(r.totalVoters) || 0), 0);
    const totalVotes = filtered.reduce((s, r) => s + (Number(r.totalVotes) || 0), 0);
    const partyTotals = new Map<string, number>();
    filtered.forEach((r) => {
      (r.parties || []).forEach((p: any) => {
        const name = p?.name || "Unknown";
        const votes = Number(p?.votes) || 0;
        partyTotals.set(name, (partyTotals.get(name) || 0) + votes);
      });
    });
    const partiesArray = [...partyTotals.entries()].map(([name, votes]) => ({ name, votes }));
    return { rows: filtered, totalVoters, totalVotes, partiesArray };
  }, [allRecords, summaryDivision, summaryDistrict, summaryConstituency, summaryBooth]);
  const allowedTabsForRole = (role: string | null) => {
    switch (role) {
      case "Presiding officer":
        return ["add", "pending", "local", "view", "summary", "all"];
      case "Pooling agents":
        return ["pending", "local", "view", "summary", "all"];
      case "Returning officer":
        return ["pending", "local", "view", "summary", "all"];
      case "District Commission Office":
      case "District Election Commission Office":
      case "EC Office HQ":
        return ["pending", "local", "view", "summary", "all"];
      case "Visitor":
        return ["view", "summary", "all"];
      case null:
      default:
        return ["pending", "view", "all", "summary"];
    }
  };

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

    preloadMeta();
    // load party data for admin tab
    loadParties();
    loadPartyAssignments();
  }, []);

  // When location or assignments change, pre-fill party names for this constituency (presiding officer flow)
  useEffect(() => {
    const match = partyAssignments.find(
      (a) =>
        a.division === formDivision &&
        a.district === formDistrict &&
        a.constituency === formConstituency
    );
    if (match && match.party_ids.length) {
      const names = match.party_ids
        .map((pid) => partyMap.get(pid)?.name)
        .filter(Boolean) as string[];
      setAssignedPartyNames(names);
      setParty1Name(names[0] || "");
      setParty2Name(names[1] || "");
      setParty3Name(names[2] || "");
      setParty4Name(names[3] || "");
      setParty5Name(names[4] || "");
    } else {
      setAssignedPartyNames([]);
    }
  }, [formDivision, formDistrict, formConstituency, partyAssignments, partyMap]);

  // helper to keep boothName consistent with meta
  const setFormBoothFromMeta = (booth: string) => {
    setBoothName((prev) => prev || booth);
  };

  const preloadMeta = async () => {
    if (!supabase) return;
    try {
      const { data } = await supabase.auth.getSession();
      const meta = data.session?.user.user_metadata || {};
      if (meta.fullName) {
        setOfficerName((prev) => prev || meta.fullName);
      }
      if (meta.booth) {
        setBoothName((prev) => prev || meta.booth);
        setFormBoothFromMeta(meta.booth);
      }
      if (meta.division) setFormDivision((prev) => prev || meta.division);
      if (meta.district) setFormDistrict((prev) => prev || meta.district);
      if (meta.constituency) setFormConstituency((prev) => prev || meta.constituency);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    if (sessionEmail) preloadMeta();
  }, [sessionEmail]);

  const checkNetwork = async () => {
    if (!window.ethereum) {
      setNetworkOk(null);
      return;
    }
    try {
      const provider = new BrowserProvider(window.ethereum);
      const net = await provider.getNetwork();
      setNetworkOk(Number(net.chainId) === 11155111);
    } catch {
      setNetworkOk(null);
    }
  };

  // ---------- Political parties (Supabase) ----------
  const loadParties = async () => {
    if (!supabase) return;
    const { data, error } = await supabase.from("political_parties").select("*").order("name");
    if (error) {
      setStatus(error.message);
      return;
    }
    setPartyList(data || []);
  };

  const loadPartyAssignments = async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from("constituency_parties")
      .select("*")
      .order("division")
      .order("district")
      .order("constituency");
    if (error) {
      setStatus(error.message);
      return;
    }
    const rows =
      (data || []).map((r: any) => ({
        id: r.id,
        division: r.division,
        district: r.district,
        constituency: r.constituency,
        party_ids: [r.party_id], // will be aggregated below
      })) || [];

    // aggregate by location so we can render parties list
    const byKey = new Map<string, { id: string; division: string; district: string; constituency: string; party_ids: string[] }>();
    rows.forEach((r) => {
      const key = `${r.division}|${r.district}|${r.constituency}`;
      const existing = byKey.get(key);
      if (existing) {
        existing.party_ids.push(...r.party_ids);
      } else {
        byKey.set(key, { ...r });
      }
    });
    setPartyAssignments([...byKey.values()]);
  };

  const addParty = async () => {
    if (!supabase) return;
    if (!partyName.trim()) {
      setStatus("Party name required");
      return;
    }
    const { error } = await supabase.from("political_parties").insert({
      name: partyName.trim(),
      acronym: partyAcronym.trim(),
      symbol_description: partySymbol.trim(),
    });
    if (error) {
      setStatus(error.message);
      return;
    }
    setPartyName("");
    setPartyAcronym("");
    setPartySymbol("");
    setStatus("Party added");
    loadParties();
  };

  const saveAssignment = async () => {
    if (!supabase) return;
    if (!assignDivision || !assignDistrict || !assignConstituency) {
      setStatus("Select division, district, constituency");
      return;
    }
    if (assignParties.length === 0) {
      setStatus("Add at least one party");
      return;
    }
    // upsert each party_id row; unique constraint will prevent dupes
    const rows = assignParties.map((pid) => ({
      division: assignDivision,
      district: assignDistrict,
      constituency: assignConstituency,
      party_id: pid,
    }));
    const { error } = await supabase.from("constituency_parties").upsert(rows, { onConflict: "division,district,constituency,party_id" });
    if (error) {
      setStatus(error.message);
      return;
    }
    setStatus("Saved constituency parties");
    setAssignParties([]);
    loadPartyAssignments();
  };

  const removeAssignment = async (key: string, partyId?: string) => {
    if (!supabase) return;
    const [div, dist, cons] = key.split("|");
    let query = supabase
      .from("constituency_parties")
      .delete()
      .eq("division", div)
      .eq("district", dist)
      .eq("constituency", cons);
    if (partyId) query = query.eq("party_id", partyId);
    const { error } = await query;
    if (error) {
      setStatus(error.message);
      return;
    }
    loadPartyAssignments();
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
      if (userCategory === "Visitor") {
        // Visitors are auto-approved and do not need admin review
        setUserApproved(true);
      }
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
  const allowedTabs = isAdmin ? ["admin", "pending", "accountsPending", "accountsApproved", "parties", "all", "summary", "view"]
    : allowedTabsForRole(userCategory);

  useEffect(() => {
    if (isAdmin) return;
    if (!allowedTabs.includes(tab)) {
      setTab(allowedTabs[0] as any);
    }
  }, [userCategory, isAdmin, tab]);

  // auto-load approved records once when summary or all records tab is opened and cache is empty
  useEffect(() => {
    if ((tab === "summary" || tab === "all") && !approvedCache && !recordsLoading) {
      loadRecords();
    }
  }, [tab, approvedCache, recordsLoading]);

  // simple filter for "View All Records" (placeholder data set)
  useEffect(() => {
    const filtered = allRecords.filter((r) => {
      const divOk = !allDivision || r.division === allDivision;
      const distOk = !allDistrict || r.district === allDistrict;
      const consOk = !allConstituency || r.constituency === allConstituency;
      const boothOk = !allBooth || r.booth === allBooth;
      return divOk && distOk && consOk && boothOk;
    });
    setFilteredRecords(filtered);
  }, [allDivision, allDistrict, allConstituency, allBooth, allRecords]);

  const loadRecords = async (force = false) => {
    if (recordsLoading) return;
    if (approvedCache && !force) {
      setAllRecords(approvedCache);
      setStatus("Records loaded (cached)");
      return;
    }
    setRecordsLoading(true);
    setStatus("Loading records...");
    try {
      const base = PIN_BASE.replace(/\/pin$/, "");
      const records = await fetchApproved({ baseUrl: base });
      const mapped = records.map((r: any) => {
        let payload: any = {};
        try {
          payload = JSON.parse(r.data || "{}");
        } catch {
          payload = {};
        }
        const parties = Array.isArray(payload.parties) ? payload.parties : [];
        const totalVotes = parties.reduce((s: number, p: any) => s + (Number(p?.votes) || 0), 0);
        return {
          tx: r.tx_hash || r.tx || r.id || "",
          executedAt: r.created_at ? new Date(r.created_at).toISOString() : "",
          division: r.division || payload.division || "",
          district: r.district || payload.district || "",
          constituency: r.constituency || payload.constituency || "",
          booth: r.booth || payload.booth || payload.boothName || "",
          presidingName: payload.officerName || payload.presidingOfficer || "",
          presidingPhone: payload.officerPhone || payload.presidingPhone || "",
          agents: payload.agents || [],
          totalVoters: payload.totalVoters || "",
          totalVotes,
          parties,
        cid: r.cid,
        data: r.data,
      };
    });
      setAllRecords(mapped);
      setApprovedCache(mapped);
      setStatus("Records loaded");
    } catch (err: any) {
      setStatus(err.message || "Failed to load records");
    } finally {
      setRecordsLoading(false);
    }
  };

  const getScope = () => {
    const metaDivision = formDivision || "";
    const metaDistrict = formDistrict || "";
    const metaConst = formConstituency || "";
    const metaBooth = boothName || "";
    switch (userCategory) {
      case "Presiding officer":
      case "Pooling agents":
        return { division: metaDivision, district: metaDistrict, constituency: metaConst, booth: metaBooth };
      case "Returning officer":
        return { division: metaDivision, district: metaDistrict, constituency: metaConst, booth: "" };
      case "District Commission Office":
      case "District Election Commission Office":
        return { division: metaDivision, district: metaDistrict, constituency: "", booth: "" };
      case "EC Office HQ":
        return { division: metaDivision, district: "", constituency: "", booth: "" };
      default:
        return { division: "", district: "", constituency: "", booth: "" };
    }
  };

  // Allow selecting lower levels even if role is higher; options are still constrained by scope values.
  const isLevelAllowed = (_level: "division" | "district" | "constituency" | "booth") => true;

  const loadLocalRecords = async () => {
    setStatus("Loading local records...");
    try {
      const base = PIN_BASE.replace(/\/pin$/, "");
      const scope = getScope();
      let records: any[] = [];
      if (approvedCache) {
        records = approvedCache;
      } else {
        records = await fetchApproved({
          baseUrl: base,
          division: scope.division || undefined,
          district: scope.district || undefined,
          constituency: scope.constituency || undefined,
          booth: scope.booth || undefined,
        });
        setApprovedCache(records);
      }
      const scoped = records
        .map((r: any) => {
          let payload: any = {};
          try {
            payload = JSON.parse(r.data || "{}");
          } catch {
            payload = {};
          }
          const parties = Array.isArray(payload.parties) ? payload.parties : [];
          const totalVotes = parties.reduce((s: number, p: any) => s + (Number(p?.votes) || 0), 0);
          return {
            tx: r.tx_hash || r.tx || r.id || "",
            executedAt: r.created_at ? new Date(r.created_at).toISOString() : "",
            division: r.division || payload.division || "",
            district: r.district || payload.district || "",
            constituency: r.constituency || payload.constituency || "",
            booth: r.booth || payload.booth || payload.boothName || "",
            presidingName: payload.officerName || payload.presidingOfficer || "",
            presidingPhone: payload.officerPhone || payload.presidingPhone || "",
            agents: payload.agents || [],
            totalVoters: payload.totalVoters || "",
            totalVotes,
            parties,
            cid: r.cid,
            data: r.data,
          };
        })
        .filter((r: any) => {
          const divOk =
            (scope.division ? r.division === scope.division : true) &&
            (!localDivision || r.division === localDivision);
          const distOk =
            (scope.district ? r.district === scope.district : true) &&
            (!localDistrict || r.district === localDistrict);
          const consOk =
            (scope.constituency ? r.constituency === scope.constituency : true) &&
            (!localConstituency || r.constituency === localConstituency);
          const boothOk =
            (scope.booth ? r.booth === scope.booth : true) &&
            (!localBooth || r.booth === localBooth);
          return divOk && distOk && consOk && boothOk;
        });
      setLocalRecords(scoped);
      setStatus("Records loaded");
    } catch (err: any) {
      setStatus(err.message || "Failed to load local records");
    }
  };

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

  const fetchApprovedAccounts = async () => {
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
    setAdminLoading(true);
    try {
      const res = await fetch(`${ADMIN_BASE}/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(await res.text());
      const json = await res.json();
      const approved = (json.users || []).filter((u: any) => u.approved);
      setAdminApprovedList(approved);
      setStatus("Loaded approved users");
    } catch (err: any) {
      setStatus(err.message || "Failed to load approved");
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
    if (!formDivision.trim() || !formDistrict.trim() || !formConstituency.trim() || !boothName.trim()) {
      setStatus("Division, district, constituency, and booth are required.");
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
      division: formDivision.trim(),
      district: formDistrict.trim(),
      constituency: formConstituency.trim(),
      totalVoters: total,
      parties,
      timestamp: new Date().toISOString(),
      presidingOfficer: {
        name: officerName.trim(),
        email: sessionEmail || "",
      },
      expectedAgents: Number(expectedAgents) || 0,
      agentNames: [],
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

  // ---- Auth-only landing ----
  if (!sessionEmail || (!effectiveApproved)) {
    return (
      <div className="page auth-only">
        <div className="auth-layout">
          <div className="auth-center card">
            <h1>{authMode === "signup" ? "Sign Up" : "Login"}</h1>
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

          <div className="auth-hero">
            <div className="hero-kicker">
              <h3 className="hero-kicker-title">IntegriVote</h3>
              <p className="hero-kicker-sub">
                A Multi-Signature Blockchain Framework for Mitigating Post-Vote Rigging in Paper-Based Electoral Systems
              </p>
            </div>
            <h2 className="hero-title">ELECTORAL INTEGRITY. SECURED</h2>
            <p className="hero-sub">
              Decentralized Multi-Signature Verification for Paper-Based Voting. Eliminating Post-Count Manipulation Through Blockchain Transparency.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
          <div className="layout" style={{ gridTemplateColumns: sidebarOpen ? "260px 1fr" : "1fr" }}>
        <aside className={`sidebar ${sidebarOpen ? "open" : "collapsed"}`}>
          <div className="sidebar-title">Workspace</div>
          <div className="sidebar-section">Nav</div>
          {allowedTabs.includes("upload") && canWrite && <button className={`side-btn ${tab === "upload" ? "active" : ""}`} onClick={() => { setTab("upload"); setSidebarOpen(false);} }>Upload File</button>}
          {allowedTabs.includes("add") && canWrite && <button className={`side-btn ${tab === "add" ? "active" : ""}`} onClick={() => { setTab("add"); setSidebarOpen(false);} }>Add Record</button>}
          {allowedTabs.includes("pending") && <button className={`side-btn ${tab === "pending" ? "active" : ""}`} onClick={() => { fetchPendingResults(); setTab("pending"); setSidebarOpen(false);} }>Pending Records</button>}
          {allowedTabs.includes("local") && <button className={`side-btn ${tab === "local" ? "active" : ""}`} onClick={() => { loadLocalRecords(); setTab("local"); setSidebarOpen(false);} }>View Local Records</button>}
          {allowedTabs.includes("all") && <button className={`side-btn ${tab === "all" ? "active" : ""}`} onClick={() => { setTab("all"); setSidebarOpen(false);} }>View All Records</button>}
          {allowedTabs.includes("summary") && <button className={`side-btn ${tab === "summary" ? "active" : ""}`} onClick={() => { setTab("summary"); setSidebarOpen(false);} }>Result Summary</button>}
          {allowedTabs.includes("view") && <button className={`side-btn ${tab === "view" ? "active" : ""}`} onClick={() => { setTab("view"); setSidebarOpen(false);} }>View by Tx</button>}
          {allowedTabs.includes("verify") && <button className={`side-btn ${tab === "verify" ? "active" : ""}`} onClick={() => { setTab("verify"); setSidebarOpen(false);} }>Verify Record</button>}
          {isAdmin && allowedTabs.includes("accountsPending") && <button className={`side-btn ${tab === "accountsPending" ? "active" : ""}`} onClick={() => { fetchPending(); setTab("accountsPending"); setSidebarOpen(false);} }>Pending Account Requests</button>}
          {isAdmin && allowedTabs.includes("accountsApproved") && <button className={`side-btn ${tab === "accountsApproved" ? "active" : ""}`} onClick={() => { fetchApprovedAccounts(); setTab("accountsApproved"); setSidebarOpen(false);} }>Approved Accounts</button>}
          {isAdmin && allowedTabs.includes("parties") && <button className={`side-btn ${tab === "parties" ? "active" : ""}`} onClick={() => { setTab("parties"); setSidebarOpen(false);} }>Add Political Parties</button>}
          <a className="side-btn" href="https://wry-artichoke-f03.notion.site/316187047c39804ab44dc668ea74652d?v=316187047c3980088a66000cd6260d96&pvs=73" target="_blank" rel="noreferrer">
            Wiki
          </a>
          {/* All Transactions option intentionally removed for admin */}
          <div className="sidebar-section">Account</div>
          {sessionEmail ? (
            <>
              <p className="muted small">{sessionEmail}</p>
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
            <p className="muted small">Sign in from header</p>
          )}
        </aside>

        <main className="main">
          <div className="top-bar">
            <nav className="nav">
              <button className="hamburger" onClick={() => setSidebarOpen((o) => !o)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M4 6h16v2H4V6Zm0 5h16v2H4v-2Zm0 5h16v2H4v-2Z" />
                </svg>
              </button>
              <div className="brand">IntegriVote</div>
              <div className="nav-spacer" />
            <div className="nav-icons">
              <div className="icon-wrap" onClick={() => { setUserMenuOpen((o) => !o); setWalletMenuOpen(false); }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 12c2.8 0 5-2.2 5-5s-2.2-5-5-5-5 2.2-5 5 2.2 5 5 5Zm0 2c-3.3 0-10 1.7-10 5v3h20v-3c0-3.3-6.7-5-10-5Z" />
                </svg>
                  {userMenuOpen && (
                    <div className="dropdown">
                      <p className="label">User</p>
                      <p className="muted small">{sessionEmail || "Not signed in"}</p>
                      {sessionEmail && (
                        <>
                          <p className="muted small">Role: {userCategory || "—"}</p>
                          <p className="muted small">Approved: {userApproved ? "Yes" : "Pending"}</p>
                          <p className="muted small">
                            Location: {formDivision || "—"} / {formDistrict || "—"} / {formConstituency || "—"} / {boothName || "—"}
                          </p>
                        </>
                      )}
                      {sessionEmail ? (
                        <button className="pill" onClick={async () => { await supabase?.auth.signOut(); setSessionEmail(null); setUserMenuOpen(false); }}>
                          Sign out
                        </button>
                      ) : (
                        <button className="pill" onClick={() => { setAuthMode("signin"); setUserMenuOpen(false); }}>
                          Sign in
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div className="icon-wrap" onClick={() => { setWalletMenuOpen((o) => !o); setUserMenuOpen(false); }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M20 7V5a2 2 0 0 0-2-2H4C2.9 3 2 3.9 2 5v14c0 1.1.9 2 2 2h16a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2Zm-2-2v2H4V5h14Zm2 12H4V9h16v8Zm-3-4.5a1.5 1.5 0 1 1-3 0a1.5 1.5 0 0 1 3 0Z" />
                  </svg>
                  {walletMenuOpen && (
                    <div className="dropdown">
                      <p className="label">Wallet</p>
                      <button className="btn" onClick={connectWallet}>
                        {account ? `Connected: ${account.slice(0, 6)}…${account.slice(-4)}` : "Connect Wallet"}
                      </button>
                      <p className="muted">Contract: {CONTRACT_ADDRESS ?? "set CONTRACT_ADDRESS"}</p>
                      {networkOk === true && <p className="ok small">Network: Ethereum Sepolia</p>}
                      {networkOk === false && <p className="warn small">Wrong network: switch to Ethereum Sepolia (chainId 11155111)</p>}
                      {networkOk === null && <p className="muted small">Network: unknown</p>}
                    </div>
                  )}
                </div>
              </div>
            </nav>
          </div>

          <header className="hero">
            <h1>IntegriVote</h1>
            <p className="subhead">A Multi-Signature Blockchain Framework for Mitigating Post-Vote Rigging in Paper-Based Electoral Systems</p>
          </header>

          <section className="panel-area">
            {tab === "upload" && (
              <div className="card single">
                <h2>Upload to Pinata</h2>
                <p className="muted">
                  Upload a file to Pinata/IPFS. Weâ€™ll return a CID and pre-fill it on the Add page.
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
                <label className="label">Division *</label>
                <input value={formDivision} onChange={(e) => setFormDivision(e.target.value)} placeholder="Auto-filled from your profile" />
              </div>
              <div>
                <label className="label">District *</label>
                <input value={formDistrict} onChange={(e) => setFormDistrict(e.target.value)} placeholder="Auto-filled from your profile" />
              </div>
              <div>
                <label className="label">Constituency *</label>
                <input value={formConstituency} onChange={(e) => setFormConstituency(e.target.value)} placeholder="Auto-filled from your profile" />
              </div>
              <div>
                <label className="label">3) Total number of voters *</label>
                <input value={totalVoters} onChange={(e) => setTotalVoters(e.target.value)} />
              </div>
              <div>
                <label className="label">4) Party 1 name *</label>
                <input value={party1Name} onChange={(e) => setParty1Name(e.target.value)} readOnly={assignedPartyNames.length > 0 && !!assignedPartyNames[0]} />
              </div>
              <div>
                <label className="label">Party 1 votes *</label>
                <input value={party1Votes} onChange={(e) => setParty1Votes(e.target.value)} />
              </div>
              <div>
                <label className="label">5) Party 2 name *</label>
                <input value={party2Name} onChange={(e) => setParty2Name(e.target.value)} readOnly={assignedPartyNames.length > 1 && !!assignedPartyNames[1]} />
              </div>
              <div>
                <label className="label">Party 2 votes *</label>
                <input value={party2Votes} onChange={(e) => setParty2Votes(e.target.value)} />
              </div>
              <div>
                <label className="label">6) Party 3 name *</label>
                <input value={party3Name} onChange={(e) => setParty3Name(e.target.value)} readOnly={assignedPartyNames.length > 2 && !!assignedPartyNames[2]} />
              </div>
              <div>
                <label className="label">Party 3 votes *</label>
                <input value={party3Votes} onChange={(e) => setParty3Votes(e.target.value)} />
              </div>
              <div>
                <label className="label">7) Party 4 name (optional)</label>
                <input value={party4Name} onChange={(e) => setParty4Name(e.target.value)} readOnly={assignedPartyNames.length > 3 && !!assignedPartyNames[3]} />
              </div>
              <div>
                <label className="label">Party 4 votes (optional)</label>
                <input value={party4Votes} onChange={(e) => setParty4Votes(e.target.value)} />
              </div>
              <div>
                <label className="label">8) Party 5 name (optional)</label>
                <input value={party5Name} onChange={(e) => setParty5Name(e.target.value)} readOnly={assignedPartyNames.length > 4 && !!assignedPartyNames[4]} />
              </div>
              <div>
                <label className="label">Party 5 votes (optional)</label>
                <input value={party5Votes} onChange={(e) => setParty5Votes(e.target.value)} />
              </div>
            </div>
            <button
              className="add-btn"
              style={{ width: "100%", marginTop: "8px" }}
              onClick={() => fileInputRef.current?.click()}
            >
              Add Scanned Document/ Image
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
                        <a href={`https://sepolia.etherscan.io/tx/${lastTx}`} target="_blank" rel="noreferrer">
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
                        <p className="muted small">{[p.division, p.district, p.constituency].filter(Boolean).join(" â€º ")}</p>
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

            {tab === "local" && (
              <div className="card single">
                <h2>View Local Records</h2>
                <p className="muted">Scoped to your assigned location (based on your account).</p>
                {(() => {
                  const scope = getScope();
                  return (
                    <>
                <div className="filter-row">
                  <select
                    value={localDivision}
                    onChange={(e) => {
                      setLocalDivision(e.target.value);
                      setLocalDistrict("");
                      setLocalConstituency("");
                      setLocalBooth("");
                    }}
                    disabled={!isLevelAllowed("division")}
                  >
                    <option value="">{scope.division || "Any Division"}</option>
                    {getDivisions()
                      .filter((d) => !scope.division || d.name === scope.division)
                      .map((d) => (
                        <option key={d.name} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                  </select>
                  <select
                    value={localDistrict}
                    onChange={(e) => {
                      setLocalDistrict(e.target.value);
                      setLocalConstituency("");
                      setLocalBooth("");
                    }}
                    disabled={!isLevelAllowed("district")}
                  >
                    <option value="">{scope.district || "Any District"}</option>
                    {getDistricts(localDivision || scope.division)
                      .filter((d) => !scope.district || d.name === scope.district)
                      .map((d) => (
                        <option key={d.name} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                  </select>
                  <select
                    value={localConstituency}
                    onChange={(e) => {
                      setLocalConstituency(e.target.value);
                      setLocalBooth("");
                    }}
                    disabled={!isLevelAllowed("constituency")}
                  >
                    <option value="">{scope.constituency || "Any Constituency"}</option>
                    {getConstituencies(localDivision || scope.division, localDistrict || scope.district)
                      .filter((c) => !scope.constituency || c === scope.constituency)
                      .map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                  </select>
                  <select
                    value={localBooth}
                    onChange={(e) => setLocalBooth(e.target.value)}
                    disabled={!isLevelAllowed("booth")}
                  >
                    <option value="">{scope.booth || "Any Booth"}</option>
                    {getBooths(localConstituency || scope.constituency)
                      .filter((b) => !scope.booth || b === scope.booth)
                      .map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="filter-row" style={{ justifyContent: "flex-end", display: "flex", gap: "10px" }}>
                  <button className="pill" onClick={loadLocalRecords}>Search</button>
                </div>
                    </>
                  );
                })()}
                <div className="table-card">
                  <div className="table-header">
                    <div className="col name">Tx ID</div>
                    <div className="col cid">Executed At</div>
                    <div className="col size">Division</div>
                    <div className="col date">District</div>
                    <div className="col actions">Constituency / Booth</div>
                  </div>
                  <div className="table-body">
                    {localRecords.length === 0 && <div className="empty">No results yet.</div>}
                    {localRecords.map((r) => (
                      <div className="row clickable" key={r.tx} onClick={() => setSelectedLocalRecord(r)}>
                        <div className="col name mono">{r.tx}</div>
                        <div className="col cid">{r.executedAt}</div>
                        <div className="col size">{r.division}</div>
                        <div className="col date">{r.district}</div>
                        <div className="col actions">{r.constituency} / {r.booth}</div>
                      </div>
                    ))}
                  </div>
                </div>
                {selectedLocalRecord && (
                  <div className="card">
                    <h3>Record Detail</h3>
                    <p><strong>Transaction ID:</strong> {selectedLocalRecord.tx}</p>
                    <p><strong>Executed At:</strong> {selectedLocalRecord.executedAt}</p>
                    <p><strong>Division:</strong> {selectedLocalRecord.division}</p>
                    <p><strong>District:</strong> {selectedLocalRecord.district}</p>
                    <p><strong>Constituency:</strong> {selectedLocalRecord.constituency}</p>
                    <p><strong>Polling Booth:</strong> {selectedLocalRecord.booth}</p>
                    <p><strong>Presiding Officer:</strong> {selectedLocalRecord.presidingName} ({selectedLocalRecord.presidingPhone})</p>
                    <p><strong>Total Voters:</strong> {selectedLocalRecord.totalVoters}</p>
                    <p><strong>Total Votes Casted:</strong> {selectedLocalRecord.totalVotes}</p>
                    <p><strong>Parties:</strong></p>
                    <ul>
                      {selectedLocalRecord.parties?.map((p: any) => (
                        <li key={p.name}>{p.name}: {p.votes}</li>
                      ))}
                    </ul>
                    {selectedLocalRecord.cid && (
                      <p>
                        <strong>IPFS:</strong>{" "}
                        <a href={`https://ipfs.io/ipfs/${selectedLocalRecord.cid}`} target="_blank" rel="noreferrer">
                          {selectedLocalRecord.cid}
                        </a>
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {tab === "all" && (
              <div className="card single">
                <h2>View All Records</h2>
                <div className="filter-row">
                  <select value={allDivision} onChange={(e) => { setAllDivision(e.target.value); setAllDistrict(""); setAllConstituency(""); setAllBooth(""); }}>
                    <option value="">Any Division</option>
                    {getDivisions().map((d) => (
                      <option key={d.name} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                  <select value={allDistrict} onChange={(e) => { setAllDistrict(e.target.value); setAllConstituency(""); setAllBooth(""); }}>
                    <option value="">Any District</option>
                    {getDistricts(allDivision).map((d) => (
                      <option key={d.name} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                  <select value={allConstituency} onChange={(e) => { setAllConstituency(e.target.value); setAllBooth(""); }}>
                    <option value="">Any Constituency</option>
                    {getConstituencies(allDivision, allDistrict).map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select value={allBooth} onChange={(e) => setAllBooth(e.target.value)}>
                    <option value="">Any Booth</option>
                    {getBooths(allConstituency).map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div className="filter-row" style={{ justifyContent: "flex-end", display: "flex", gap: "10px" }}>
                    <button className="pill" onClick={() => loadRecords(true)}>Search</button>
                </div>
                <div className="table-card">
                  <div className="table-header">
                    <div className="col name">Tx ID</div>
                    <div className="col cid">Executed At</div>
                    <div className="col size">Division</div>
                    <div className="col date">District</div>
                    <div className="col actions">Constituency / Booth</div>
                  </div>
                  <div className="table-body">
                    {filteredRecords.length === 0 && <div className="empty">No results yet. (Connect to data source)</div>}
                    {filteredRecords.map((r) => (
                      <div className="row clickable" key={r.tx} onClick={() => setSelectedRecord(r)}>
                        <div className="col name mono">{r.tx}</div>
                        <div className="col cid">{r.executedAt}</div>
                        <div className="col size">{r.division}</div>
                        <div className="col date">{r.district}</div>
                        <div className="col actions">{r.constituency} / {r.booth}</div>
                      </div>
                    ))}
                  </div>
                </div>
                {selectedRecord && (
                  <div className="card">
                    <h3>Record Detail</h3>
                    <p><strong>Transaction ID:</strong> {selectedRecord.tx}</p>
                    <p><strong>Executed At:</strong> {selectedRecord.executedAt}</p>
                    <p><strong>Division:</strong> {selectedRecord.division}</p>
                    <p><strong>District:</strong> {selectedRecord.district}</p>
                    <p><strong>Constituency:</strong> {selectedRecord.constituency}</p>
                    <p><strong>Polling Booth:</strong> {selectedRecord.booth}</p>
                    <p><strong>Presiding Officer:</strong> {selectedRecord.presidingName} ({selectedRecord.presidingPhone})</p>
                    <p><strong>Polling Agents:</strong> {selectedRecord.agents?.map((a: any) => `${a.name} (${a.phone})`).join(", ")}</p>
                    <p><strong>Total Voters:</strong> {selectedRecord.totalVoters}</p>
                    <p><strong>Total Votes Casted:</strong> {selectedRecord.totalVotes}</p>
                    <p><strong>Parties:</strong></p>
                    <ul>
                      {selectedRecord.parties?.map((p: any) => (
                        <li key={p.name}>{p.name}: {p.votes}</li>
                      ))}
                    </ul>
                    {selectedRecord.cid && (
                      <p>
                        <strong>IPFS:</strong>{" "}
                        <a href={`https://ipfs.io/ipfs/${selectedRecord.cid}`} target="_blank" rel="noreferrer">
                          {selectedRecord.cid}
                        </a>
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {tab === "summary" && (
              <div className="card single">
                <h2>Result Summary</h2>
                <p className="muted small">Filter by location to update the charts; defaults to nationwide totals.</p>

                <div className="form-grid" style={{ gridTemplateColumns: "repeat(5, minmax(0, 1fr))" }}>
                  <div>
                    <label className="label">Division</label>
                    <select value={summaryDivision} onChange={(e) => { setSummaryDivision(e.target.value); setSummaryDistrict(""); setSummaryConstituency(""); setSummaryBooth(""); }}>
                      <option value="">Any Division</option>
                      {getDivisions().map((d) => (
                        <option key={d.name} value={d.name}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">District</label>
                    <select value={summaryDistrict} onChange={(e) => { setSummaryDistrict(e.target.value); setSummaryConstituency(""); setSummaryBooth(""); }} disabled={!summaryDivision}>
                      <option value="">Any District</option>
                      {getDistricts(summaryDivision).map((d) => (
                        <option key={d.name} value={d.name}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Constituency</label>
                    <select value={summaryConstituency} onChange={(e) => { setSummaryConstituency(e.target.value); setSummaryBooth(""); }} disabled={!summaryDistrict}>
                      <option value="">Any Constituency</option>
                      {getConstituencies(summaryDivision, summaryDistrict).map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Booth</label>
                    <select value={summaryBooth} onChange={(e) => setSummaryBooth(e.target.value)} disabled={!summaryConstituency}>
                      <option value="">Any Booth</option>
                      {getBooths(summaryConstituency).map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: "flex", alignItems: "flex-end" }}>
                    <button className="btn" onClick={() => setStatus("Summary filters applied")}>Filter</button>
                  </div>
                </div>

                {(() => {
                  const { totalVoters, totalVotes, partiesArray } = summaryFiltered;
                  const makePieStyle = (slices: { label: string; value: number }[]) => {
                    const total = slices.reduce((s, x) => s + x.value, 0);
                    if (total <= 0) return {};
                    const colors = ["#4ade80", "#60a5fa", "#f59e0b", "#f87171", "#a78bfa", "#34d399", "#38bdf8", "#fb7185"];
                    let current = 0;
                    const parts: string[] = [];
                    slices.forEach((s, idx) => {
                      const deg = (s.value / total) * 360;
                      const start = current;
                      const end = current + deg;
                      parts.push(`${colors[idx % colors.length]} ${start}deg ${end}deg`);
                      current += deg;
                    });
                    return { background: `conic-gradient(${parts.join(", ")})` };
                  };

                  const pie1Slices = [
                    { label: "Votes Cast", value: totalVotes },
                    { label: "Not Cast", value: Math.max(totalVoters - totalVotes, 0) },
                  ];
                  const pie2Slices = partiesArray.map((p) => ({ label: p.name, value: p.votes || 0 }));
                  const pie3Slices = pie2Slices; // same data; different title

                  const Pie = ({ title, slices, showPercent }: { title: string; slices: { label: string; value: number }[]; showPercent?: boolean }) => {
                    const total = slices.reduce((s, x) => s + x.value, 0);
                    return (
                      <div className="pie-card">
                        <p className="label">{title}</p>
                        <div className="pie-wrap">
                          <div className="pie" style={makePieStyle(slices)}>
                            {total === 0 && <span className="muted small">No data</span>}
                          </div>
                          <div className="legend">
                            {slices.map((s, idx) => {
                              const colors = ["#4ade80", "#60a5fa", "#f59e0b", "#f87171", "#a78bfa", "#34d399", "#38bdf8", "#fb7185"];
                              return (
                                <div className="legend-row" key={`${title}-${s.label}-${idx}`}>
                                  <span className="dot" style={{ background: colors[idx % colors.length] }} />
                                  <span>{s.label}</span>
                                  <span className="mono">
                                    {showPercent
                                      ? total > 0
                                        ? `${((s.value / total) * 100).toFixed(1)}%`
                                        : "0%"
                                      : s.value}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  };

                  return (
                    <div className="pie-grid">
                      <Pie title="Total Voters vs Votes Cast" slices={pie1Slices} showPercent />
                      <Pie title="Vote Share by Party (%)" slices={pie2Slices} showPercent />
                      <Pie title="Total Votes by Party" slices={pie3Slices} />
                    </div>
                  );
                })()}
              </div>
            )}

            {tab === "accountsPending" && isAdmin && (
              <div className="card single">
                <h2>Pending Account Requests</h2>
                <div className="table-card">
                  <div className="table-header">
                    <div className="col name">Email</div>
                    <div className="col size">Category</div>
                    <div className="col cid">Division</div>
                    <div className="col date">District</div>
                    <div className="col actions">Actions</div>
                  </div>
                  <div className="table-body">
                    {adminPending.length === 0 && <div className="empty">No pending requests.</div>}
                    {adminPending.map((u) => (
                      <div className="row" key={u.id}>
                        <div className="col name mono">{u.email}</div>
                        <div className="col size">{u.category}</div>
                        <div className="col cid">{u.division || "-"}</div>
                        <div className="col date">{u.district || "-"}</div>
                        <div className="col actions" style={{ display: "flex", gap: "8px" }}>
                          <button className="pill" onClick={() => decideUser(u.id, true)}>Approve</button>
                          <button className="pill" onClick={() => decideUser(u.id, false)}>Reject</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === "accountsApproved" && isAdmin && (
              <div className="card single">
                <h2>Approved Accounts</h2>
                <div className="table-card">
                  <div className="table-header">
                    <div className="col name">Email</div>
                    <div className="col size">Category</div>
                    <div className="col cid">Division</div>
                    <div className="col date">District</div>
                  </div>
                  <div className="table-body">
                    {adminApprovedList.length === 0 && <div className="empty">No approved accounts.</div>}
                    {adminApprovedList.map((u) => (
                      <div className="row" key={u.id}>
                        <div className="col name mono">{u.email}</div>
                        <div className="col size">{u.category}</div>
                        <div className="col cid">{u.division || "-"}</div>
                        <div className="col date">{u.district || "-"}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === "parties" && (
              <div className="card single">
                <h2>Add Political Parties</h2>
                <p className="muted small">Manage global party list and per-constituency assignments.</p>
                {!isAdmin && (
                  <p className="muted">Admin only. Sign in as the admin email to manage parties.</p>
                )}
                {isAdmin && (
                <>

                <div className="form-grid">
                  <div>
                    <label className="label">Party name</label>
                    <input value={partyName} onChange={(e) => setPartyName(e.target.value)} placeholder="e.g., National Unity Party" />
                  </div>
                  <div>
                    <label className="label">Acronym</label>
                    <input value={partyAcronym} onChange={(e) => setPartyAcronym(e.target.value)} placeholder="e.g., NUP" />
                  </div>
                  <div>
                    <label className="label">Symbol description</label>
                    <input value={partySymbol} onChange={(e) => setPartySymbol(e.target.value)} placeholder="e.g., Boat" />
                  </div>
                </div>
                <button
                  className="btn"
                  onClick={addParty}
                >
                  Add Political Party
                </button>

                <div className="table-card" style={{ marginTop: "16px" }}>
                  <div className="table-header">
                    <div className="col name">Name</div>
                    <div className="col size">Acronym</div>
                    <div className="col cid">Symbol</div>
                  </div>
                  <div className="table-body">
                    {partyList.length === 0 && <div className="empty">No parties yet.</div>}
                    {partyList.map((p, idx) => (
                      <div className="row" key={`${p.id}-${idx}`}>
                        <div className="col name">{p.name}</div>
                        <div className="col size">{p.acronym || "—"}</div>
                        <div className="col cid">{p.symbol_description || "—"}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <h3 style={{ marginTop: "24px" }}>Assign Political Parties to Constituency</h3>
                <div className="form-grid">
                  <div>
                    <label className="label">Division</label>
                    <select value={assignDivision} onChange={(e) => { setAssignDivision(e.target.value); setAssignDistrict(""); setAssignConstituency(""); }}>
                      <option value="">Select division</option>
                      {getDivisions().map((d) => (
                        <option key={d.name} value={d.name}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">District</label>
                    <select
                      value={assignDistrict}
                      onChange={(e) => { setAssignDistrict(e.target.value); setAssignConstituency(""); }}
                      disabled={!assignDivision}
                    >
                      <option value="">Select district</option>
                      {getDistricts(assignDivision).map((d) => (
                        <option key={d.name} value={d.name}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Constituency</label>
                    <select
                      value={assignConstituency}
                      onChange={(e) => setAssignConstituency(e.target.value)}
                      disabled={!assignDistrict}
                    >
                      <option value="">Select constituency</option>
                      {getConstituencies(assignDivision, assignDistrict).map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Political party</label>
                    <select
                      value={assignSelectedParty}
                      onChange={(e) => setAssignSelectedParty(e.target.value)}
                      disabled={partyList.length === 0}
                    >
                      <option value="">Select party</option>
                      {partyList.map((p) => (
                        <option key={p.id} value={p.id}>{p.name} ({p.acronym || "—"})</option>
                      ))}
                    </select>
                    <button
                      className="pill"
                      style={{ marginTop: "8px" }}
                      onClick={() => {
                        if (!assignSelectedParty) return;
                        setAssignParties((prev) => (prev.includes(assignSelectedParty) ? prev : [...prev, assignSelectedParty]));
                      }}
                    >
                      Add +
                    </button>
                  </div>
                </div>

                <div className="table-card" style={{ marginTop: "12px" }}>
                  <div className="table-header">
                    <div className="col name">Parties for this constituency</div>
                  </div>
                  <div className="table-body">
                    {assignParties.length === 0 && <div className="empty">None added yet.</div>}
                    {assignParties.map((pid) => (
                      <div className="row" key={pid}>
                        <div className="col name">{partyMap.get(pid)?.name || pid}</div>
                        <div className="col actions">
                          <button className="pill" onClick={() => setAssignParties((prev) => prev.filter((x) => x !== pid))}>Remove</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  className="btn primary"
                  style={{ marginTop: "12px" }}
                  onClick={saveAssignment}
                >
                  Save constituency parties
                </button>

                <div className="table-card" style={{ marginTop: "16px" }}>
                  <div className="table-header">
                    <div className="col name">Division</div>
                    <div className="col size">District</div>
                    <div className="col cid">Constituency</div>
                    <div className="col date">Parties</div>
                    <div className="col actions">Actions</div>
                  </div>
                  <div className="table-body">
                    {partyAssignments.length === 0 && <div className="empty">No assignments yet.</div>}
                    {partyAssignments.map((a, idx) => {
                      const key = `${a.division}|${a.district}|${a.constituency}`;
                      const names = a.party_ids.map((pid) => partyMap.get(pid)?.name || pid).join(", ");
                      return (
                        <div className="row" key={`${a.constituency}-${idx}`}>
                          <div className="col name">{a.division}</div>
                          <div className="col size">{a.district}</div>
                          <div className="col cid">{a.constituency}</div>
                          <div className="col date">{names || "—"}</div>
                          <div className="col actions">
                            <button className="pill" onClick={() => removeAssignment(key)}>Clear</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <p className="muted small" style={{ marginTop: "8px" }}>
                  Note: This UI stores data in-memory only. Hook up a backend (Supabase table) to persist the global party list and constituency assignments.
                </p>
                </>
                )}
              </div>
            )}

            {tab === "txlist" && isAdmin && (
              <div className="card single">
                <h2>All Transactions</h2>
              <p className="muted small">Fetched from Etherscan for contract address.</p>
                <button className="btn" onClick={async () => {
                  setStatus("Loading transaction IDs...");
                  try {
                    const base = PIN_BASE.replace(/\/pin$/, "");
                    const res = await fetch(`${base.replace(/\/$/, "")}/txlist`);
                    if (!res.ok) throw new Error(await res.text());
                    const json = await res.json();
                    const items = (json.items || []).map((tx: any) => ({ tx }));
                    setFilteredRecords(items);
                    setStatus(`Loaded ${items.length || 0} transactions`);
                  } catch (err: any) {
                    setStatus(err.message || "Failed to load tx list");
                  }
                }}>
                  Refresh
                </button>
                <div className="table-card">
                  <div className="table-header">
                    <div className="col name">Tx ID</div>
                  </div>
                  <div className="table-body">
                    {filteredRecords.length === 0 && <div className="empty">No transactions yet.</div>}
                    {filteredRecords.map((r, idx) => (
                      <div className="row" key={`${r.tx}-${idx}`}>
                        <div className="col name mono">{r.tx}</div>
                      </div>
                    ))}
                  </div>
                </div>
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
                <h2>Admin â€” Pending approvals</h2>
                <button className="btn" onClick={fetchPending} disabled={adminLoading}>
                  {adminLoading ? "Loading..." : "Refresh"}
                </button>
            {adminPending.length === 0 && <p className="muted">No pending users.</p>}
            {adminPending.map((u) => (
              <div key={u.id} className="row admin-row">
                <div>
                  <p><strong>{u.email}</strong></p>
                  <p className="muted small">{u.category}</p>
                  <p className="muted small">{u.fullName || ""} {u.phone ? `Â· ${u.phone}` : ""}</p>
                  <p className="muted small">
                    {[u.division, u.district, u.constituency, u.booth].filter(Boolean).join(" â€º ")}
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

