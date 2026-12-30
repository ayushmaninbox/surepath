// Adviser view: the same engine run over many borrowers, then sorted.
import { points } from "./format.ts";
import { evaluate, type RateResult, type Verdict } from "./rate-ready.ts";
import { NAMES, rateState } from "./rate-state.ts";
import type { Workspace } from "./types.ts";

const FICTIONAL: [string, number, number, number, number][] = [
  // name, score, balance, months left, rate
  ["Neha Kulkarni", 764, 6200000, 204, 9.1],
  ["Arjun Nair", 812, 3800000, 150, 7.5],
  ["Farah Khan", 742, 5400000, 228, 7.85],
  ["Vikram Rao", 803, 8800000, 192, 8.25],
  ["Sneha Iyer", 668, 3100000, 180, 8.1],
];
const RANK: Record<Verdict, number> = {
  now: 0,
  fix: 1,
  confirm: 1,
  improve: 2,
  stop: 3,
};

function reason(r: RateResult) {
  switch (r.verdict) {
    case "now":
      return `Pays ${points(r.spreadGap)} above the rate for this score`;
    case "fix":
      return "A repaid loan still shows as open";
    case "confirm":
      return "One open loan to confirm";
    case "improve":
      return `Worth calling once the score reaches ${r.next![0]}`;
    case "stop":
      return "Rate already fits. No call needed";
  }
}

export function buildQueue(saved: { name: string; data: Workspace }[]) {
  const people = [
    ...saved.map((p) => {
      const { score, rate, result } = rateState(p.data);
      return { id: p.name, name: NAMES[p.name] ?? p.name, score, rate, result };
    }),
    ...FICTIONAL.map(([name, score, balance, months, rate]) => ({
      id: name,
      name,
      score,
      rate,
      result: evaluate({ score, balance, months, rate }),
    })),
  ];
  return people
    .flatMap(({ result, ...p }) =>
      result
        ? [
            {
              ...p,
              verdict: result.verdict,
              why: reason(result),
              saving:
                result.verdict === "now"
                  ? result.now!.saving
                  : result.best.saving,
            },
          ]
        : [],
    )
    .sort(
      (a, b) => RANK[a.verdict] - RANK[b.verdict] || b.saving - a.saving,
    );
}
export type QueueRow = ReturnType<typeof buildQueue>[number];
