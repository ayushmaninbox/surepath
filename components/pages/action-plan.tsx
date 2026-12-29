"use client";
import { ArrowRight, Check } from "lucide-react";
import type { FormEvent } from "react";
import { shortDate } from "@/lib/format";
import { nextAction } from "@/lib/rate-state";
import { PageHead } from "../shell";
import { TargetCheck } from "../target-check";
import { Button, ButtonLink, Card, Field } from "../ui";
import { useWorkspace } from "../workspace";

export function ActionPlan() {
  const { data, save } = useWorkspace(),
    next = nextAction(data);

  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      fields = new FormData(form),
      text = String(fields.get("text")).trim();
    if (!text) return;
    save("Added a task", (d) => {
      d.plans.push({ text, date: String(fields.get("date")) });
    });
    form.reset();
  }

  return (
    <>
      <PageHead title="Action plan" about="Your next steps, with dates" />
      <Card title="Do this next" about={next.text}>
        <ButtonLink href={next.href}>
          Start <ArrowRight aria-hidden="true" />
        </ButtonLink>
      </Card>
      <TargetCheck />
      <Card title="Tasks" about="You mark these yourself">
        {!data.plans.length && (
          <p>No tasks yet. Save a plan from Rate-Ready or the Repayment lab.</p>
        )}
        <ul className="tasks">
          {data.plans.map((t, i) => (
            <li key={i}>
              <label>
                <input
                  type="checkbox"
                  checked={!!t.done}
                  onChange={() =>
                    save((t.done ? "Reopened: " : "Done: ") + t.text, (d) => {
                      d.plans[i].done = !t.done;
                    })
                  }
                />
                <Check aria-hidden="true" />
                <span>{t.text}</span>
              </label>
              {t.date && <time dateTime={t.date}>{shortDate(t.date)}</time>}
            </li>
          ))}
        </ul>
        <form className="add-task" onSubmit={add}>
          <Field label="New task" name="text" required />
          <Field label="Due date" name="date" type="date" />
          <Button type="submit" variant="ghost">
            Add task
          </Button>
        </form>
      </Card>
    </>
  );
}
