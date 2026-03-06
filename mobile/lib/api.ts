import { env } from "./env";

import type { AdminUser } from "../types/admin";
import type { ApprovedResult, PendingResult, RecordRow } from "../types/pending";

function endpoint(path: string): string {
  if (!env.pinServerBaseUrl) throw new Error("Missing EXPO_PUBLIC_PIN_SERVER_URL");
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${env.pinServerBaseUrl}${normalized}`;
}

function withQuery(path: string, params?: Record<string, string | undefined>): string {
  if (!params) return path;
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v) qs.set(k, v);
  });
  const s = qs.toString();
  return s ? `${path}?${s}` : path;
}

async function parseError(res: Response): Promise<string> {
  const text = await res.text();
  if (!text) return `HTTP ${res.status}`;
  try {
    const parsed = JSON.parse(text);
    return parsed.error || parsed.message || text;
  } catch {
    return text;
  }
}

async function getJson<T>(path: string, token?: string): Promise<T> {
  const res = await fetch(endpoint(path), {
    headers: token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : undefined,
  });
  if (!res.ok) throw new Error(await parseError(res));
  return (await res.json()) as T;
}

async function postJson<T>(path: string, body: unknown, token?: string): Promise<T> {
  const res = await fetch(endpoint(path), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return (await res.json()) as T;
}

export async function createPending(payload: {
  data: string;
  cid: string;
  expectedAgents: number;
  token: string;
}) {
  return postJson<PendingResult>("/pending", payload, payload.token);
}

export async function fetchPending(token: string) {
  return getJson<{ items: PendingResult[] }>("/pending", token);
}

export async function signPending(id: string, token: string) {
  return postJson<{ ok: boolean; alreadySigned?: boolean }>("/pending/sign", { id }, token);
}

export async function finalizePending(id: string, txHash: string, token: string) {
  return postJson<{ ok: boolean }>("/pending/finalize", { id, txHash }, token);
}

export async function fetchApproved(filters?: {
  division?: string;
  district?: string;
  constituency?: string;
  booth?: string;
}) {
  return getJson<{ items: ApprovedResult[] }>(withQuery("/approved", filters));
}

export async function fetchRecords(filters?: {
  division?: string;
  district?: string;
  constituency?: string;
  booth?: string;
}) {
  return getJson<{ items: RecordRow[] }>(withQuery("/records", filters));
}

export async function fetchTxList() {
  return getJson<{ items: string[] }>("/txlist");
}

export async function fetchAdminPendingUsers(token: string) {
  return getJson<{ pending: AdminUser[] }>("/admin/pending-users", token);
}

export async function fetchAdminUsers(token: string) {
  return getJson<{ users: AdminUser[] }>("/admin/users", token);
}

export async function adminApproveUser(params: {
  token: string;
  userId: string;
  approve: boolean;
}) {
  return postJson<{ ok: boolean }>(
    "/admin/approve",
    { userId: params.userId, approve: params.approve },
    params.token
  );
}
