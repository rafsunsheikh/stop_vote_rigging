export type AdminUser = {
  id: string;
  email: string;
  category?: string;
  fullName?: string;
  phone?: string;
  organization?: string;
  division?: string;
  district?: string;
  constituency?: string;
  booth?: string;
  approved?: boolean;
  created_at?: string;
};
