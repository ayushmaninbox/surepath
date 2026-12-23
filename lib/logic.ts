import type { Account, Draft, Report } from "./types.ts";

// Turns the text of a credit report into fields. A person confirms every field.
export function parse(pages: string[]): Draft {
  const text = pages.join("\n"),
    get = (s: string, re: RegExp) => s.match(re)?.[1]?.trim(),
    num = (s?: string) => (s == null ? null : Number(s.replaceAll(",", "")));
  const accounts = text
    .split(/(?=^(?:bank|lender|member name)\s*:)/im)
    .filter((x) => /^(bank|lender|member name)\s*:/i.test(x))
    .map((x) => ({
      bank: get(x, /:\s*(.+)/),
      num: get(x, /(?:num|account (?:no\.?|number))\s*:\s*[^\n]*?(\d{4})\s*$/im),
      balance: num(get(x, /balance:\s*(?:INR|Rs\.?|₹)?\s*([\d,\.]+)/i)),
      limit: num(get(x, /limit:\s*([\d,\.]+)/i)),
      min: num(get(x, /min:\s*([\d.]+)/i)),
      apr: num(get(x, /apr:\s*([\d.]+)/i)),
      months: num(get(x, /months:\s*(\d+)/i)),
      status: get(x, /status:\s*(.+)/i),
      type: get(x, /type:\s*(.+)/i),
    }));
  return {
    kind: /certificate/i.test(text) ? "Certificate" : "Report",
    date: get(text, /date:\s*(\d{4}-\d\d-\d\d)/i),
    score: num(get(text, /score:\s*(\d{3})/i)),
    enquiries: num(get(text, /enquiries:\s*(\d+)/i)),
    accounts,
  };
}

// Monthly payment. p = amount owed, r = yearly rate in %, n = months left.
export function emi(p: number, r: number, n: number) {
  const i = r / 1200;
  return i ? (p * i) / (1 - (1 + i) ** -n) : p / n;
}

export type Strategy = "Utilisation" | "Interest" | "Balanced";
type Payable = { balance: number; limit?: number | null; apr?: number | null };

// Splits a budget across cards, ₹100 at a time, to whichever card ranks highest.
export function allocate(cards: Payable[], budget: number, mode: Strategy) {
  const pay = cards.map(() => 0);
  let left = budget;
  while (left > 0) {
    let best = -Infinity,
      j = -1;
    cards.forEach((a, i) => {
      const owed = a.balance - pay[i];
      if (owed <= 0) return;
      const usage = owed / (a.limit || 1),
        rate = (a.apr || 0) / 100,
        value =
          mode === "Interest" ? rate : mode === "Balanced" ? usage + rate : usage;
      if (value > best) {
        best = value;
        j = i;
      }
    });
    if (j < 0) break;
    const v = Math.min(100, left, cards[j].balance - pay[j]);
    pay[j] += v;
    left -= v;
  }
  return pay;
}

// Is this the same account? Same lender and same last four digits.
type Identity = Pick<Account, "bank" | "num">;
export function match(a: Identity, b: Identity) {
  return (
    a.num === b.num &&
    a.bank.trim().toLowerCase() === b.bank.trim().toLowerCase()
  );
}

// Does the latest report agree with a loan closure certificate?
export function reconcile(cert: Report, report?: Report) {
  const a = cert.accounts[0],
    hits = report?.accounts.filter((x) => match(x, a)) || [];
  if (!report || hits.length !== 1 || a.status !== "Closed" || a.balance !== 0)
    return "Review identity and evidence";
  if (report.date <= cert.date) return "Await newer report";
  return hits[0].balance === 0 && hits[0].status === "Closed"
    ? "Verified"
    : "Review discrepancy";
}
