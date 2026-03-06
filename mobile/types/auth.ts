export type UserMeta = {
  category?: string;
  approved?: boolean;
  division?: string;
  district?: string;
  constituency?: string;
  booth?: string;
  fullName?: string;
  phone?: string;
  organization?: string;
};

export function getUserMeta(input: unknown): UserMeta {
  if (!input || typeof input !== "object") return {};
  return input as UserMeta;
}
