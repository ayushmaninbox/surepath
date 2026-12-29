"use client";
import { longDate, money } from "@/lib/format";
import { match } from "@/lib/logic";
import { AccountRows } from "../account-rows";
import { PageHead } from "../shell";
import { ButtonLink, Card, Row } from "../ui";
import { useWorkspace } from "../workspace";

const signed = (x: number) =>
  x === 0 ? "No change" : (x > 0 ? "Up " : "Down ") + money(Math.abs(x));

export function ReportChanges() {
  const { latest, previous } = useWorkspace();
  const head = (
    <PageHead title="Report changes" about="Compare your two latest reports" />
  );
  if (!latest || !previous)
    return (
      <>
        {head}
        <Card
          title="Two reports needed"
          about="Add a second report to see what moved between them."
        >
          <ButtonLink href="/documents">Add a report</ButtonLink>
        </Card>
      </>
    );
  return (
    <>
      {head}
      <div className="halves">
        {[previous, latest].map((r, i) => (
          <Card
            key={i}
            title={longDate(r.date)}
            about={i ? "Latest report" : "Earlier report"}
          >
            <Row label="Score">{r.score ?? "—"}</Row>
            <Row label="Enquiries">{r.enquiries ?? "—"}</Row>
            <AccountRows report={r} />
          </Card>
        ))}
      </div>
      <Card
        id="moves"
        title="Balance movements"
        about="Reports can have different dates, and nobody can tell exactly what moved the score."
      >
        {latest.accounts.map((a) => {
          const before = previous.accounts.filter((x) => match(x, a));
          return (
            <Row key={a.bank + a.num} label={`${a.bank} ••${a.num}`} note={a.type}>
              {before.length === 1
                ? signed(a.balance - before[0].balance)
                : "New, or check the match"}
            </Row>
          );
        })}
        {previous.accounts
          .filter((a) => !latest.accounts.some((b) => match(a, b)))
          .map((a) => (
            <Row key={a.bank + a.num} label={`${a.bank} ••${a.num}`} note={a.type}>
              Not in the latest report
            </Row>
          ))}
      </Card>
    </>
  );
}
