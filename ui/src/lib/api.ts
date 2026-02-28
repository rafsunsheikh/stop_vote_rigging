import { Interface, JsonRpcProvider, Log } from "ethers";

export type RecordRow = {
  tx: string;
  executedAt: string;
  division?: string;
  district?: string;
  constituency?: string;
  booth?: string;
  totalVoters?: number;
  totalVotes?: number;
  cid?: string;
  data?: string;
  signer?: string;
};

export async function fetchApproved(opts: {
  baseUrl: string;
  division?: string;
  district?: string;
  constituency?: string;
  booth?: string;
}) {
  const params = new URLSearchParams();
  if (opts.division) params.set("division", opts.division);
  if (opts.district) params.set("district", opts.district);
  if (opts.constituency) params.set("constituency", opts.constituency);
  if (opts.booth) params.set("booth", opts.booth);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await fetch(`${opts.baseUrl.replace(/\/$/, "")}/approved${qs}`);
  if (!res.ok) throw new Error(await res.text());
  const j = await res.json();
  return (j.items || []) as any[];
}

/**
 * Fetch records directly from the chain via RPC logs (no pin server).
 */
const recordIface = new Interface([
  "event RecordStored(uint256 id,string data,string cid,address signer,uint64 createdAt)",
  "function storeRecord(string data,string cid)",
]);

export async function fetchRecords(opts: {
  rpcUrl: string;
  contract: string;
  division?: string;
  district?: string;
  constituency?: string;
  booth?: string;
}) {
  const provider = new JsonRpcProvider(opts.rpcUrl);
  const event = recordIface.getEvent("RecordStored");
  if (!event) return [];
  const topic0 = event.topicHash;

  // ---- 1) try txlist decode first (works even when events aren’t indexed) ----
  const decodeFromTxList = async () => {
    const apiKey = import.meta.env.VITE_ETHERSCAN_API_KEY as string | undefined;
    const endpoint =
      (import.meta.env.VITE_ETHERSCAN_ENDPOINT as string | undefined) ||
      "https://api-sepolia.etherscan.io/api";
    if (!apiKey) return [] as RecordRow[];
    const url = `${endpoint}?module=account&action=txlist&address=${opts.contract}&sort=desc&apikey=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const json = await res.json();
    if (json.status !== "1" || !Array.isArray(json.result)) return [];
    const fn = recordIface.getFunction("storeRecord");
    const selector = fn?.selector;
    if (!selector) return [] as RecordRow[];
    const rows = (json.result as any[])
      .map((tx) => {
        try {
          if (!tx.input || !tx.input.startsWith(selector)) return null;
          const decodedInput = recordIface.decodeFunctionData("storeRecord", tx.input);
          const dataStr = decodedInput[0];
          const cid = decodedInput[1];
          let payload: any = {};
          try {
            payload = JSON.parse(dataStr);
          } catch {
            payload = {};
          }
          const parties = Array.isArray(payload.parties) ? payload.parties : [];
          const totalVotes = parties.reduce((s: number, p: any) => s + (Number(p?.votes) || 0), 0);
          return {
            tx: tx.hash || tx.transactionHash || tx.hash,
            executedAt: tx.timeStamp ? new Date(Number(tx.timeStamp) * 1000).toISOString() : "",
            division: payload.division || payload.div || "",
            district: payload.district || "",
            constituency: payload.constituency || payload.const || "",
            booth: payload.booth || payload.boothName || "",
            totalVoters: Number(payload.totalVoters) || undefined,
            totalVotes,
            cid,
            data: dataStr,
            signer: tx.from,
          } as RecordRow;
        } catch {
          return null;
        }
      })
      .filter((r): r is RecordRow => r !== null);
    return rows;
  };

  // ---- 2) try logs via RPC or explorer ----
  const decodeFromLogs = async () => {
    let logs: Log[] = [];
    try {
      logs = await provider.getLogs({
        address: opts.contract,
        topics: [topic0],
        fromBlock: 0,
        toBlock: "latest",
      });
    } catch (err: any) {
      const apiKey = import.meta.env.VITE_ETHERSCAN_API_KEY as string | undefined;
      const endpoint =
        (import.meta.env.VITE_ETHERSCAN_ENDPOINT as string | undefined) ||
        "https://api-sepolia.etherscan.io/api";
      if (apiKey) {
        const url = `${endpoint}?module=logs&action=getLogs&fromBlock=0&toBlock=latest&address=${opts.contract}&topic0=${topic0}&apikey=${apiKey}`;
        const res = await fetch(url);
        if (res.ok) {
          const json = await res.json();
          if (json.status === "1" && Array.isArray(json.result)) {
            logs = json.result as Log[];
          }
        }
      }
    }

    if (!logs.length) return [] as RecordRow[];

    const blockNums = Array.from(new Set(logs.map((l) => Number(l.blockNumber))));
    const blockMap = new Map<number, number>();
    await Promise.all(
      blockNums.map(async (bn) => {
        const b = await provider.getBlock(bn);
        if (b?.timestamp) blockMap.set(bn, Number(b.timestamp));
      })
    );

    const rows = logs
      .map((lg) => {
        try {
          const parsed = recordIface.parseLog({ data: lg.data, topics: lg.topics });
          if (!parsed) return null;
          const dataStr = parsed.args.data as string;
          let payload: any = {};
          try {
            payload = JSON.parse(dataStr);
          } catch {
            payload = {};
          }
          const executedAt = blockMap.get(Number(lg.blockNumber));
          const parties = Array.isArray(payload.parties) ? payload.parties : [];
          const totalVotes = parties.reduce((s: number, p: any) => s + (Number(p?.votes) || 0), 0);
          return {
            tx: lg.transactionHash,
            executedAt: executedAt ? new Date(executedAt * 1000).toISOString() : "",
            division: payload.division || payload.div || "",
            district: payload.district || "",
            constituency: payload.constituency || payload.const || "",
            booth: payload.booth || payload.boothName || "",
            totalVoters: Number(payload.totalVoters) || undefined,
            totalVotes,
            cid: parsed.args.cid as string,
            data: dataStr,
            signer: parsed.args.signer as string,
          } as RecordRow;
        } catch {
          return null;
        }
      })
      .filter((r): r is RecordRow => r !== null);
    return rows;
  };

  let decoded = await decodeFromTxList();
  if (!decoded.length) {
    decoded = await decodeFromLogs();
  }

  return decoded.filter((r) => {
    const divOk = !opts.division || r.division === opts.division;
    const distOk = !opts.district || r.district === opts.district;
    const consOk = !opts.constituency || r.constituency === opts.constituency;
    const boothOk = !opts.booth || r.booth === opts.booth;
    return divOk && distOk && consOk && boothOk;
  });
}
