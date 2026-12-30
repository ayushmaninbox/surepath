import { money, pct, sum } from "@/lib/format";
import type { QueueRow } from "@/lib/queue";
import { VERDICTS } from "@/lib/rate-state";
import type { Verdict } from "@/lib/rate-ready";
import { PageHead } from "../shell";
import { Card, Pill, Stat, Table } from "../ui";

const GROUPS: [string, Verdict[]][] = [
  ["Call today", ["now"]],
  ["Fix the report", ["fix", "confirm"]],
  ["Follow up later", ["improve"]],
];

export function AdviserQueue({ rows, me }: { rows: QueueRow[]; me: string }) {
  return (
    <>
      <PageHead
        title="Adviser queue"
        about="Who to call first, and why. These borrowers are fictional."
      />
      <div className="stats three" id="groups">
        {GROUPS.map(([label, verdicts]) => {
          const list = rows.filter((r) => verdicts.includes(r.verdict));
          return (
            <Stat
              key={label}
              label={label}
              value={list.length}
              note={money(sum(list, (r) => r.saving)) + " possible savings"}
            />
          );
        })}
      </div>
      <Card id="queue">
        <Table
          columns={["Borrower", "Score", "Rate", "Next step", "Why", "Possible saving"]}
          best={me}
          rows={rows.map((r) => ({
            key: r.id,
            cells: [
              <strong key="n">{r.name}</strong>,
              r.score,
              pct(r.rate),
              <Pill key="v" tone={VERDICTS[r.verdict].tone}>
                {VERDICTS[r.verdict].label}
              </Pill>,
              r.why,
              r.verdict === "stop" ? "—" : money(r.saving),
            ],
          }))}
        />
      </Card>
    </>
  );
}
