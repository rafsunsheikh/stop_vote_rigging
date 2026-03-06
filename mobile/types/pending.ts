export type PendingResult = {
  id: string;
  data: string;
  cid: string;
  division?: string;
  district?: string;
  constituency?: string;
  booth?: string;
  presiding_email?: string;
  expected_agents: number;
  signed_agents?: string[];
  status?: string;
  tx_hash?: string | null;
  created_at?: string;
};

export type ApprovedResult = {
  id: string;
  data: string;
  cid: string;
  division?: string;
  district?: string;
  constituency?: string;
  booth?: string;
  presiding_email?: string;
  tx_hash?: string | null;
  created_at?: string;
};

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
