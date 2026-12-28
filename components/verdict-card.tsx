import type { ReactNode } from "react";
import { money } from "@/lib/format";
import { headline, VERDICTS, type ReadyState } from "@/lib/rate-state";
import { Pill } from "./ui";

// The answer: one next step, why, and what it could be worth.
export function VerdictCard({
  state,
  children,
}: {
  state: ReadyState;
  children?: ReactNode;
}) {
  const { label, tone } = VERDICTS[state.result.verdict],
    { title, text, amount, note } = headline(state);
  return (
    <section className="verdict" id="verdict">
      <div className="stripes" aria-hidden="true" />
      <div className="answer">
        <Pill tone={tone}>{label}</Pill>
        <h2>{title}</h2>
        <p>{text}</p>
        {children && <div className="actions">{children}</div>}
      </div>
      {!!amount && amount > 0 && (
        <div className="amount">
          <strong>{money(amount)}</strong>
          <span>{note}</span>
        </div>
      )}
    </section>
  );
}
