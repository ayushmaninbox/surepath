import assert from "node:assert/strict";
import { test } from "node:test";
import { emi } from "../lib/logic.ts";
import * as R from "../lib/rate-ready.ts";

const amit = { score: 790, balance: 5000000, months: 240, rate: 8.6 };
const cards = [
  { balance: 72000, limit: 100000, apr: 36 },
  { balance: 38000, limit: 50000, apr: 40 },
  { balance: 12000, limit: 80000, apr: 32 },
];
const rahul = {
  score: 712,
  balance: 7000000,
  months: 216,
  rate: 7.9,
  cards,
  budget: 20000,
};

test("outlay matches the EMI formula", () => {
  assert.ok(
    Math.abs(R.outlay(5e6, 240, 8.6).total - emi(5e6, 8.6, 240) * 240) < 1,
  );
  const x = R.outlay(5e6, 240, 8.6, [{ month: 0, rate: 7.65, fee: 5900 }]);
  assert.ok(Math.abs(x.total - (emi(5e6, 7.65, 240) * 240 + 5900)) < 1);
});
test("high rate for the score: ask now", () => {
  const x = R.evaluate(amit);
  assert.equal(x.verdict, "now");
  assert.ok(
    Math.abs(x.spreadGap - 0.95) < 1e-9 && Math.abs(x.scoreGap - 0.15) < 1e-9,
  );
});
test("rate already fair for the score: improve first", () => {
  const x = R.evaluate(rahul);
  assert.equal(x.verdict, "improve");
  assert.equal(x.wait, 4);
});
test("top band at a fair rate: stop", () => {
  const x = R.evaluate({ ...amit, score: 812, rate: 7.5 });
  assert.equal(x.verdict, "stop");
  assert.equal(x.next, null);
});
test("report problems come before the rate request", () => {
  assert.equal(R.evaluate({ ...amit, discrepancy: true }).verdict, "fix");
  assert.equal(R.evaluate({ ...amit, unconfirmed: true }).verdict, "confirm");
});
test("wait limit is the real break-even", () => {
  const x = R.evaluate(amit),
    at = (m: number) =>
      R.evaluate({ ...amit, waitMonths: m }).paths.find((p) => p.id === "wait")!
        .saving;
  assert.ok(x.waitLimit! > 0);
  assert.ok(
    at(x.waitLimit!) > x.now!.saving &&
      at(x.waitLimit! + 1) <= x.now!.saving,
  );
});
test("a rate below the band is never raised", () => {
  const x = R.evaluate({ ...amit, score: 660, rate: 7.2 });
  assert.equal(x.nowRate, 7.2);
  assert.equal(x.verdict, "stop");
});
test("card budget that cannot cover interest returns null", () => {
  assert.equal(R.monthsToUsage(cards, 1000, 0.3), null);
  assert.equal(R.monthsToUsage([], 1000, 0.3), 0);
});
test("RBI reporting dates", () => {
  assert.equal(R.nextReference("2026-12-24"), "2026-12-31");
  assert.equal(R.nextReference("2027-01-01"), "2027-01-09");
  assert.equal(R.nextReference("2027-02-24"), "2027-02-28");
  assert.equal(R.filedBy("2026-12-31"), "2027-01-05");
  assert.equal(R.filedBy("2027-02-28"), "2027-03-05");
  assert.equal(R.filedBy("2027-01-09"), "2027-01-13");
  assert.equal(R.addMonths("2027-01-31", 1), "2027-02-28");
});
test("schedule is dated, ordered and never in the past", () => {
  for (const p of [amit, rahul]) {
    const s = R.schedule(R.evaluate(p), "2026-12-30", {
      budget: 20000,
      enquiries: 4,
    });
    assert.ok(
      s.length >= 3 &&
        s.every(
          (x, i) => x.date >= "2026-12-30" && (!i || x.date >= s[i - 1].date),
        ),
    );
  }
});
