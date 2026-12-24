// Prepares a saved workspace for the engine, and puts the engine's answer into words.
import { money, pct, shortDate, usage } from "./format.ts";
import { match, reconcile } from "./logic.ts";
import { DEFAULTS, evaluate, type RateResult, type Verdict } from "./rate-ready.ts";
import type { Workspace } from "./types.ts";

export type Tone = "green" | "blue" | "amber" | "plain";
export const VERDICTS: Record<Verdict, { label: string; tone: Tone }> = {
  now: { label: "Ask now", tone: "green" },
  improve: { label: "Improve first", tone: "blue" },
  fix: { label: "Fix your report first", tone: "amber" },
  confirm: { label: "Confirm one loan first", tone: "amber" },
  stop: { label: "Nothing to chase", tone: "plain" },
};

export const NAMES: Record<string, string> = {
  Priya: "Priya Mehta",
  Rahul: "Rahul Sharma",
  Amit: "Amit Verma",
};

// The parts of a workspace that every page needs.
export function readWorkspace(data: Workspace) {
  const reports = data.docs
    .filter((x) => x.kind === "Report")
    .sort((a, b) => a.date.localeCompare(b.date));
  const latest = reports.at(-1);
  return {
    reports,
    latest,
    previous: reports.at(-2),
    certs: data.docs.filter((x) => x.kind === "Certificate"),
    cards:
      latest?.accounts.filter(
        (a) => a.type === "Card" && a.status !== "Closed",
      ) || [],
  };
}

// Everything the engine needs, for any saved workspace.
export function rateState(data: Workspace) {
  const { reports, latest, certs, cards } = readWorkspace(data),
    home = latest?.accounts.find(
      (a) => a.type === "Mortgage" && a.status !== "Closed",
    ),
    open = latest?.accounts.find(
      (a) =>
        a.type === "Loan" &&
        a.status !== "Closed" &&
        !certs.some((c) => match(c.accounts[0], a)),
    ),
    saved = data.rr || {};

  const input = {
    score: latest?.score ?? 0,
    balance: saved.balance ?? home?.balance ?? 0,
    months: saved.months ?? home?.months ?? 0,
    rate: saved.rate ?? home?.apr ?? 0,
    fee: saved.fee ?? DEFAULTS.fee,
    bands: saved.bands ?? DEFAULTS.bands,
    waitMonths: saved.wait,
    cards: cards.filter((a) => a.limit),
    budget: data.budget,
    discrepancy: certs.some((c) => reconcile(c, latest) !== "Verified"),
    unconfirmed: !!open && !data.openConfirmed,
  };
  const ready =
    input.score >= 300 &&
    input.balance > 0 &&
    input.months >= 2 &&
    input.rate > 0;
  return {
    ...input,
    reports,
    latest,
    home,
    open,
    result: ready ? evaluate(input) : null,
  };
}
export type RateState = ReturnType<typeof rateState>;
export type ReadyState = RateState & { result: RateResult };

export function headline(s: ReadyState) {
  const x = s.result,
    drop = x.now ? x.emi - x.now.emi : 0;
  switch (x.verdict) {
    case "now":
      return {
        title: `Ask your lender for ${pct(x.nowRate)}`,
        text: `You pay ${pct(s.rate)}, but your score of ${s.score} already supports less. Waiting for a higher score costs about ${money(drop)} a month.`,
        amount: x.now?.saving,
        note: "possible saving over the loan, after fees",
      };
    case "improve":
      return {
        title: `Reach ${x.next![0]} first, then ask for ${pct(x.nextRate)}`,
        text: `At ${s.score}, ${pct(s.rate)} is close to a normal rate. The next score band is where the money is.`,
        amount: x.best.saving,
        note: `possible saving if your score reaches ${x.next![0]}`,
      };
    case "fix":
      return {
        title: "Correct the closed loan before a lender reads your report",
        text: "Your certificate says repaid. The report disagrees, so you look more indebted than you are.",
        amount: x.best.saving,
        note: "at stake on your home loan",
      };
    case "confirm":
      return {
        title: `Is the ${s.open?.bank} loan already repaid?`,
        text: `The report shows ${money(s.open?.balance)} still owed. If that is wrong, fix it before you ask for a better rate.`,
        amount: x.best.saving,
        note: "at stake on your home loan",
      };
    case "stop":
      return {
        title: "Your rate already fits your score",
        text: `At ${s.score} you pay ${pct(s.rate)}. More points would not change enough to be worth the effort.`,
        amount: undefined,
        note: "",
      };
  }
}

// Where the waiting time comes from.
export function waitSource(s: ReadyState) {
  const x = s.result,
    before = s.reports.slice(0, -1).findLast((p) => (p.score ?? 0) >= x.next![0]),
    used = before?.accounts.filter((a) => a.type === "Card" && a.limit) || [],
    parts = [];
  if (x.usageMonths)
    parts.push(
      `At ${money(s.budget)} a month, card usage falls below 30% in ${x.usageMonths} months, assuming no new spending.`,
    );
  if (x.usageMonths === null)
    parts.push(
      "Your card budget does not bring usage below 30% within three years.",
    );
  if (before && used.length)
    parts.push(
      `You scored ${before.score} on ${shortDate(before.date)}, when usage was ${usage(used)}.`,
    );
  parts.push(
    "Nobody can promise a score, so move the slider to test your own guess.",
  );
  return parts.join(" ");
}

export function rateLetter(s: ReadyState) {
  const x = s.result;
  return `Dear ${s.home?.bank || "Lender"},

I have a home loan${s.home ? " ending " + s.home.num : ""} with INR ${s.balance.toLocaleString("en-IN")} outstanding and ${s.months} months remaining. My current rate is ${pct(s.rate)}.

My credit score is ${s.score}, from my report dated ${s.latest!.date}. I understand that rates near ${pct(x.nowRate)} are available to borrowers with a similar score.

Please review the margin on my loan and offer ${pct(x.nowRate)}. Kindly confirm in writing the new rate, the conversion fee, the new EMI at the same remaining tenure, and the start date.

If you cannot offer this, please share the process for a foreclosure statement and my list of property documents.

Thank you.`;
}

// The one thing to do next, and the page that does it.
export function nextAction(data: Workspace): { text: string; href: string } {
  const { latest, certs, cards } = readWorkspace(data);
  if (certs.some((c) => reconcile(c, latest) !== "Verified"))
    return { text: "Review closure evidence", href: "/disputes" };
  if (rateState(data).unconfirmed)
    return {
      text: "Already repaid this loan? Add your closure certificate",
      href: "/documents",
    };
  if (cards.length)
    return { text: "Compare card repayment options", href: "/repayment-lab" };
  if (latest?.accounts.some((a) => a.type === "Mortgage"))
    return { text: "Check your home loan rate", href: "/rate-ready" };
  if (certs.length)
    return { text: "Closure verified. Review progress", href: "/progress" };
  return {
    text: "Already repaid this loan? Add your closure certificate",
    href: "/documents",
  };
}
