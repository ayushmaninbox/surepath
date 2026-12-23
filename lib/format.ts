export const money = (x?: number | null) =>
  x == null ? "Unknown" : "₹" + Math.round(x).toLocaleString("en-IN");

export const pct = (x: number) => x.toFixed(2) + "%";
export const points = (x: number) => x.toFixed(2) + " points";

export const sum = <T>(list: T[], pick: (x: T) => number) =>
  list.reduce((n, x) => n + pick(x), 0);

// Card usage: total owed divided by total limit.
export const usage = (cards: { balance: number; limit?: number | null }[]) =>
  cards.length && cards.every((a) => a.limit && a.limit > 0)
    ? (
        (100 * sum(cards, (a) => a.balance)) /
        sum(cards, (a) => a.limit!)
      ).toFixed(2) + "%"
    : "—";

const utc = (s: string) => new Date(s + "T00:00:00Z");
export const shortDate = (s: string) =>
  utc(s).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
export const longDate = (s: string) =>
  utc(s).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

export function today() {
  const t = new Date();
  return new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()))
    .toISOString()
    .slice(0, 10);
}
