"use client";
import { longDate } from "@/lib/format";
import { reconcile } from "@/lib/logic";
import { ScoreChart } from "../score-chart";
import { PageHead } from "../shell";
import { TargetCheck } from "../target-check";
import { Card, Row } from "../ui";
import { useWorkspace } from "../workspace";

export function Progress() {
  const { data, reports, certs, latest } = useWorkspace();
  return (
    <>
      <PageHead title="Progress" about="What changed, and what is verified" />
      {latest && <ScoreChart />}
      <TargetCheck />
      <div className="halves">
        <Card title="Reported scores">
          {reports.length ? (
            reports.map((r, i) => (
              <Row key={i} label={longDate(r.date)}>
                {r.score ?? "—"}
              </Row>
            ))
          ) : (
            <p>No reports yet.</p>
          )}
        </Card>
        <Card title="Closed loans">
          {certs.length ? (
            certs.map((c, i) => (
              <Row key={i} label={c.accounts[0].bank}>
                {reconcile(c, latest)}
              </Row>
            ))
          ) : (
            <p>No certificates yet.</p>
          )}
        </Card>
      </div>
      <Card title="Activity">
        {data.events.length ? (
          <ul className="events">
            {data.events.map((e, i) => {
              const [when, ...what] = e.split(" · ");
              return (
                <li key={i}>
                  <span>{what.join(" · ")}</span>
                  <time>{when}</time>
                </li>
              );
            })}
          </ul>
        ) : (
          <p>Nothing yet. Your saved changes appear here.</p>
        )}
      </Card>
    </>
  );
}
