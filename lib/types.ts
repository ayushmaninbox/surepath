export type Account = {
  bank: string;
  num: string;
  balance: number;
  status: "Active" | "Closed";
  type: "Card" | "Loan" | "Mortgage";
  limit?: number | null;
  min?: number | null;
  apr?: number | null;
  months?: number | null;
};

export type Report = {
  kind: "Report" | "Certificate";
  date: string;
  score: number | null;
  enquiries: number | null;
  accounts: Account[];
  key?: string;
};

// A report as read from a PDF. Any field can be missing until a person confirms it.
export type DraftAccount = { [K in keyof Account]?: Account[K] | string | null };
export type Draft = {
  kind?: string;
  date?: string;
  score?: number | null;
  enquiries?: number | null;
  accounts: DraftAccount[];
};

export type Task = {
  text: string;
  date?: string;
  done?: boolean;
  rr?: boolean;
  target?: { bank: string; num: string; balance: number; date: string };
};

export type Band = [score: number, rate: number];

export type RateSettings = {
  balance?: number;
  months?: number;
  rate?: number;
  fee?: number;
  bands?: Band[];
  wait?: number;
};

export type Workspace = {
  docs: Report[];
  budget: number;
  events: string[];
  plans: Task[];
  cases: Record<string, string>;
  rr?: RateSettings;
  openConfirmed?: boolean;
  loan?: number[];
};

export type User = { name: string; demo: boolean; ai: boolean };
