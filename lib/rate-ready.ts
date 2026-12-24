// Rate-Ready engine: should a borrower ask for a lower home loan rate now, or fix something first?
// Pure functions only. No score prediction, no network, no AI.
import { shortDate } from "./format.ts";
import { emi } from "./logic.ts";
import type { Band } from "./types.ts";

export const DEFAULTS = {
  // Lowest score in band, then an illustrative rate %. Based on an aggregator's
  // SBI table (Urbanmoney, Dec 2026). Editable in the app: published tables differ.
  bands: [
    [800, 7.5],
    [750, 7.65],
    [700, 7.85],
    [650, 8.1],
    [300, 8.45],
  ] as Band[],
  fee: 5900, // assumed cost each time a lender reprices the loan
  usageTarget: 0.3, // widely quoted rule of thumb, not a bureau rule
  wait: 3, // months assumed to reach the next band when cards give no estimate
  minSaving: 10000, // below this, more effort is not worth it
};

type Step = { month: number; rate: number; fee: number };
type CardDebt = { balance: number; limit?: number | null; apr?: number | null };
export type Verdict = "now" | "improve" | "fix" | "confirm" | "stop";
export type PathId = "stay" | "now" | "wait" | "both";
export type RateInput = {
  score: number;
  balance: number;
  months: number;
  rate: number;
  fee?: number;
  bands?: Band[];
  cards?: CardDebt[];
  budget?: number;
  waitMonths?: number;
  discrepancy?: boolean;
  unconfirmed?: boolean;
};

export const bandFor = (score: number, bands: Band[]) =>
  bands.find(([min]) => score >= min)!;

// Next band up that actually has a lower rate.
export function nextBand(score: number, bands: Band[]) {
  const now = bandFor(score, bands);
  return (
    bands.filter(([min, rate]) => min > score && rate < now[1]).at(-1) || null
  );
}

// Everything paid from today until the loan ends.
export function outlay(
  balance: number,
  months: number,
  rate: number,
  steps: Step[] = [],
) {
  let left = balance,
    pay = emi(balance, rate, months),
    total = 0;
  for (let m = 0; m < months; m++) {
    for (const s of steps.filter((x) => x.month === m)) {
      rate = s.rate;
      pay = emi(left, rate, months - m);
      total += s.fee;
    }
    left += (left * rate) / 1200 - pay;
    total += pay;
  }
  return { total, emi: pay };
}

// Months of the card budget needed to bring total usage to the target.
export function monthsToUsage(cards: CardDebt[], budget: number, target: number) {
  const limit = cards.reduce((s, c) => s + (c.limit || 0), 0);
  let left = cards.reduce((s, c) => s + c.balance, 0);
  if (!limit || left <= limit * target) return 0;
  const yearly = cards.reduce((s, c) => s + c.balance * (c.apr || 0), 0) / left;
  for (let m = 1; m <= 36; m++) {
    left += (left * yearly) / 1200 - budget;
    if (left <= limit * target) return m;
  }
  return null;
}

export function evaluate(input: RateInput) {
  const o = { ...DEFAULTS, ...input },
    { score, balance, months, rate, bands, fee } = o,
    cards = o.cards || [];
  const fair = bandFor(score, bands)[1],
    next = nextBand(score, bands),
    nowRate = Math.min(rate, fair),
    nextRate = next ? Math.min(nowRate, next[1]) : nowRate;
  const usageMonths = monthsToUsage(cards, o.budget || 0, o.usageTarget),
    wait = Math.min(
      months - 1,
      Math.max(1, o.waitMonths || usageMonths || o.wait),
    ),
    at = (month: number, r: number): Step => ({ month, rate: r, fee });

  const base = outlay(balance, months, rate);
  const path = (id: PathId, label: string, steps: Step[]) => {
    const x = outlay(balance, months, rate, steps);
    return { id, label, emi: x.emi, saving: base.total - x.total };
  };
  const paths = [path("stay", "Do nothing", [])];
  if (nowRate < rate) paths.push(path("now", "Ask now", [at(0, nowRate)]));
  if (next && nextRate < nowRate) {
    const waitLabel = `Wait for ${next[0]}+, then ask`,
      bothLabel = `Ask now, ask again at ${next[0]}+`;
    paths.push(path("wait", waitLabel, [at(wait, nextRate)]));
    if (nowRate < rate)
      paths.push(path("both", bothLabel, [at(0, nowRate), at(wait, nextRate)]));
  }
  const best = paths.reduce((a, b) => (b.saving > a.saving ? b : a)),
    now = paths.find((p) => p.id === "now");

  // Longest wait that still beats asking today and stopping there.
  let waitLimit: number | null = null;
  if (now && next && nextRate < nowRate) {
    waitLimit = 0;
    for (let m = 1; m < Math.min(months, 121); m++) {
      const s =
        base.total - outlay(balance, months, rate, [at(m, nextRate)]).total;
      if (s <= now.saving) break;
      waitLimit = m;
    }
  }

  const verdict: Verdict = o.discrepancy
    ? "fix"
    : o.unconfirmed
      ? "confirm"
      : best.saving < o.minSaving
        ? "stop"
        : best.id === "wait"
          ? "improve"
          : "now";
  return {
    verdict,
    paths,
    best,
    now,
    wait,
    waitLimit,
    usageMonths,
    fair,
    next,
    nowRate,
    nextRate,
    emi: base.emi,
    spreadGap: rate - nowRate, // open today at the current score
    scoreGap: nowRate - nextRate, // needs the next score band
  };
}
export type RateResult = ReturnType<typeof evaluate>;

// --- Dates. Lenders report to bureaus as of the 9th, 16th, 23rd and last day
// of each month (RBI, from 1 July 2026). Files follow within 4 days, or by the
// 5th of the next month for the month-end file.
const iso = (d: Date) => d.toISOString().slice(0, 10),
  utc = (s: string) => new Date(s + "T00:00:00Z");

export function addDays(s: string, n: number) {
  const d = utc(s);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
}

export function addMonths(s: string, n: number) {
  const d = utc(s),
    day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
  d.setUTCDate(Math.min(day, last.getUTCDate()));
  return iso(d);
}

export function nextReference(from: string) {
  const d = utc(from),
    y = d.getUTCFullYear(),
    m = d.getUTCMonth();
  return [
    ...[9, 16, 23].map((x) => iso(new Date(Date.UTC(y, m, x)))),
    iso(new Date(Date.UTC(y, m + 1, 0))),
    iso(new Date(Date.UTC(y, m + 1, 9))),
  ].find((x) => x >= from)!;
}

export function filedBy(ref: string) {
  const d = utc(ref);
  return d.getUTCDate() > 23
    ? iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 5)))
    : addDays(ref, 4);
}

export type PlanStep = { date: string; text: string; why: string };

export function schedule(
  result: RateResult,
  today: string,
  { budget = 0, enquiries = 0 } = {},
) {
  const steps: PlanStep[] = [],
    add = (date: string, text: string, why: string) =>
      steps.push({ date, text, why }),
    { verdict, next, wait, usageMonths } = result;
  if (verdict === "confirm") {
    add(
      today,
      "Confirm whether the open loan is already repaid",
      "An old loan shown as open makes you look more indebted.",
    );
    return steps;
  }
  if (verdict === "fix") {
    add(
      today,
      "Send the correction request to the lender and bureau",
      "Attach the closure certificate.",
    );
    add(
      addDays(today, 30),
      "Import a new report and check the loan shows Closed",
      "Disputes are normally due an answer within 30 days.",
    );
    add(
      addDays(today, 31),
      "Ask for the lower rate with a clean report",
      "The lender will read the same report.",
    );
    return steps;
  }
  if (verdict === "stop") {
    add(
      addMonths(today, 6),
      "Compare your rate again",
      "Bank margins for new borrowers change over time.",
    );
    return steps;
  }
  if (verdict === "now") {
    add(
      today,
      "Send the rate request to your current lender",
      "Same bank first: no new loan application needed.",
    );
    add(
      addDays(today, 7),
      "Follow up and ask for the offer in writing",
      "Check the new rate, the fee and the start date.",
    );
    add(
      addDays(today, 21),
      "No fair offer? Compare one transfer",
      "One chosen lender, not several applications at once.",
    );
  }
  if (next && result.scoreGap > 0) {
    const first = nextReference(addDays(today, 3));
    let lastRef = nextReference(addMonths(today, wait));
    if (usageMonths && budget)
      for (let i = 0; i < Math.min(wait, usageMonths, 12); i++) {
        const ref = i ? addMonths(first, i) : first;
        lastRef = ref;
        add(
          addDays(ref, -2),
          `Pay ₹${Math.round(budget).toLocaleString("en-IN")} towards your cards`,
          `Before the ${shortDate(ref)} reporting date. Lenders file by ${shortDate(filedBy(ref))}.`,
        );
      }
    if (enquiries >= 3)
      add(
        today,
        "Pause new credit applications",
        `${enquiries} recent enquiries are already on your report.`,
      );
    add(
      addDays(filedBy(lastRef), 3),
      `Import a new report. If it shows ${next[0]}+, ask ${verdict === "now" ? "again" : "for the lower rate"}`,
      "This step depends on your real score, not an estimate.",
    );
  }
  return steps.sort((a, b) => a.date.localeCompare(b.date));
}
