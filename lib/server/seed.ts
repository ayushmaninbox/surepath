// Fictional borrowers for the demo.
import type { Account, Report, Workspace } from "../types.ts";

export const DEMO = ["Priya", "Rahul", "Amit"];
export const isDemo = (name: string) => DEMO.includes(name);

const card = (
  bank: string,
  num: string,
  balance: number,
  limit: number,
  apr: number,
  min: number,
): Account => ({
  bank,
  num,
  balance,
  limit,
  apr,
  min,
  status: "Active",
  type: "Card",
});
const mortgage = (
  bank: string,
  num: string,
  balance: number,
  apr: number,
  months: number,
): Account => ({
  bank,
  num,
  balance,
  apr,
  months,
  status: "Active",
  type: "Mortgage",
});
const report = (
  date: string,
  score: number,
  accounts: Account[],
  enquiries = 0,
): Report => ({ date, score, accounts, enquiries, kind: "Report" });

const cards = [
  card("HDFC", "1378", 72000, 100000, 36, 3600),
  card("SBI", "2099", 38000, 50000, 40, 1900),
  card("ICICI", "7812", 12000, 80000, 32, 600),
];
const rahulHome = mortgage("SBI", "5507", 7000000, 7.9, 216);

const REPORTS: Record<string, Report[]> = {
  Priya: [
    report("2026-12-15", 681, [
      {
        bank: "Axis Bank",
        num: "4821",
        balance: 47000,
        status: "Active",
        type: "Loan",
      },
      mortgage("HDFC", "6630", 4200000, 8.35, 204),
    ]),
  ],
  Rahul: [
    report(
      "2026-11-15",
      754,
      [{ ...cards[0], balance: 24000 }, ...cards.slice(1), rahulHome],
      1,
    ),
    report("2026-12-15", 712, [...cards, rahulHome], 4),
  ],
  Amit: [
    report("2026-12-15", 790, [
      mortgage("Axis Bank", "4821", 5000000, 8.6, 240),
    ]),
  ],
};

export const seed = (name: string): Workspace => ({
  docs: isDemo(name) ? REPORTS[name] : [],
  budget: 20000,
  events: [],
  plans: [],
  cases: {},
});
