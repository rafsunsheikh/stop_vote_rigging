export function normalizePinBase(url: string): string {
  const trimmed = (url || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  return trimmed.endsWith("/api") ? trimmed : `${trimmed}/api`;
}

export const env = {
  pinServerBaseUrl: normalizePinBase(process.env.EXPO_PUBLIC_PIN_SERVER_URL || ""),
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL || "",
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "",
  rpcUrl: process.env.EXPO_PUBLIC_RPC_URL || "",
  contractAddress: process.env.EXPO_PUBLIC_CONTRACT_ADDRESS || "",
  adminEmail: process.env.EXPO_PUBLIC_ADMIN_EMAIL || ""
};

export function envIssues(): string[] {
  const issues: string[] = [];
  if (!env.pinServerBaseUrl) issues.push("Missing EXPO_PUBLIC_PIN_SERVER_URL");
  if (!env.supabaseUrl) issues.push("Missing EXPO_PUBLIC_SUPABASE_URL");
  if (!env.supabaseAnonKey) issues.push("Missing EXPO_PUBLIC_SUPABASE_ANON_KEY");
  return issues;
}
