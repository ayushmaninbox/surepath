"use client";
import { money } from "@/lib/format";
import { match } from "@/lib/logic";
import type { Report, Task } from "@/lib/types";
import { Card, Row } from "./ui";
import { useWorkspace } from "./workspace";

export function targetStatus(task: Task, latest?: Report) {
  const { target } = task;
  if (!target) return "";
  const hits = latest?.accounts.filter((x) => match(x, target)) || [];
  if (!latest || latest.date <= target.date) return "Waiting for a new report";
  if (hits.length !== 1) return "Check the account match";
  return hits[0].balance <= target.balance
    ? "Target reached"
    : "Still above target";
}

// Compares the latest reported balance with each saved repayment target.
export function TargetCheck() {
  const { data, latest } = useWorkspace(),
    tasks = data.plans.filter((t) => t.target);
  return (
    !!tasks.length && (
      <Card
        title="Did the payments show up?"
        about="Compares your latest report with each saved target. It does not check single payments."
      >
        {tasks.map((t) => (
          <Row
            key={t.text}
            label={`${t.target!.bank} ••${t.target!.num}`}
            note={`Target ${money(t.target!.balance)}`}
          >
            {targetStatus(t, latest)}
          </Row>
        ))}
      </Card>
    )
  );
}
