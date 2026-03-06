import type { ApprovedResult, RecordRow } from "../types/pending";

export type PartyVote = {
  name: string;
  votes: number;
};

export type RecordView = {
  tx: string;
  executedAt: string;
  division: string;
  district: string;
  constituency: string;
  booth: string;
  totalVoters: number;
  totalVotes: number;
  parties: PartyVote[];
  cid: string;
  data: string;
  signer?: string;
};

function asNumber(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function parsePayload(data: string): any {
  try {
    return JSON.parse(data || "{}");
  } catch {
    return {};
  }
}

export function fromApproved(r: ApprovedResult): RecordView {
  const payload = parsePayload(r.data || "{}");
  const parties = Array.isArray(payload.parties)
    ? payload.parties.map((p: any) => ({ name: p?.name || "Unknown", votes: asNumber(p?.votes) }))
    : [];
  const totalVotes = parties.reduce((sum: number, p: PartyVote) => sum + p.votes, 0);
  return {
    tx: r.tx_hash || r.id,
    executedAt: r.created_at ? new Date(r.created_at).toISOString() : "",
    division: r.division || payload.division || "",
    district: r.district || payload.district || "",
    constituency: r.constituency || payload.constituency || "",
    booth: r.booth || payload.booth || payload.boothName || "",
    totalVoters: asNumber(payload.totalVoters),
    totalVotes,
    parties,
    cid: r.cid || "",
    data: r.data || "",
  };
}

export function fromRecordRow(r: RecordRow): RecordView {
  const payload = parsePayload(r.data || "{}");
  const parties = Array.isArray(payload.parties)
    ? payload.parties.map((p: any) => ({ name: p?.name || "Unknown", votes: asNumber(p?.votes) }))
    : [];
  const totalVotes = parties.length
    ? parties.reduce((sum: number, p: PartyVote) => sum + p.votes, 0)
    : asNumber(r.totalVotes);
  return {
    tx: r.tx,
    executedAt: r.executedAt || "",
    division: r.division || payload.division || "",
    district: r.district || payload.district || "",
    constituency: r.constituency || payload.constituency || "",
    booth: r.booth || payload.booth || payload.boothName || "",
    totalVoters: asNumber(r.totalVoters || payload.totalVoters),
    totalVotes,
    parties,
    cid: r.cid || "",
    data: r.data || "",
    signer: r.signer,
  };
}

export function computeSummary(rows: RecordView[]) {
  const totalVoters = rows.reduce((s, r) => s + asNumber(r.totalVoters), 0);
  const totalVotes = rows.reduce((s, r) => s + asNumber(r.totalVotes), 0);
  const partyMap = new Map<string, number>();
  rows.forEach((r) => {
    r.parties.forEach((p) => {
      partyMap.set(p.name, (partyMap.get(p.name) || 0) + asNumber(p.votes));
    });
  });
  const parties = [...partyMap.entries()]
    .map(([name, votes]) => ({ name, votes }))
    .sort((a, b) => b.votes - a.votes);
  return {
    totalVoters,
    totalVotes,
    turnoutPct: totalVoters > 0 ? (totalVotes / totalVoters) * 100 : 0,
    parties,
  };
}
