"use client";
import { useState, type FormEvent } from "react";
import { money, pct, points, shortDate, today } from "@/lib/format";
import { DEFAULTS, schedule } from "@/lib/rate-ready";
import {
  rateLetter,
  rateState,
  waitSource,
  type RateState,
  type ReadyState,
} from "@/lib/rate-state";
import type { Band } from "@/lib/types";
import { RateCompare } from "../rate-compare";
import { PageHead } from "../shell";
import { Actions, Button, ButtonLink, Card, Field, Pill, Table } from "../ui";
import { VerdictCard } from "../verdict-card";
import { downloadLetter, useWorkspace } from "../workspace";

export function RateReady() {
  const { data, rate, save } = useWorkspace(),
    [wait, setWait] = useState<number>(), // slider position, before it is saved
    [writing, setWriting] = useState(false);
  const state = wait
    ? rateState({ ...data, rr: { ...data.rr, wait } })
    : rate;

  return (
    <>
      <PageHead
        title="Rate-Ready"
        about="Should you ask for a lower home loan rate now, or fix something first?"
      />
      {isReady(state) ? (
        <>
          <VerdictCard state={state}>
            <VerdictActions state={state} write={() => setWriting(true)} />
          </VerdictCard>
          {writing && <Letter state={state} close={() => setWriting(false)} />}
          <Gap state={state} />
          <Options
            state={state}
            move={setWait}
            keep={() =>
              wait &&
              save(`Changed the waiting time to ${wait} months`, (d) => {
                d.rr = { ...d.rr, wait };
              })
            }
          />
          <Plan state={state} />
          <details>
            <summary>Check or change the numbers</summary>
            <Numbers key={JSON.stringify(data.rr)} state={state} />
          </details>
        </>
      ) : (
        <Card
          title="Add your home loan"
          about={
            state.score
              ? "Enter the details from your latest loan statement."
              : "Import a credit report with a score first."
          }
        >
          {state.score ? (
            <Numbers state={state} />
          ) : (
            <ButtonLink href="/documents">Import a report</ButtonLink>
          )}
        </Card>
      )}
      <details>
        <summary>Compare any two rates, month by month</summary>
        <RateCompare />
      </details>
    </>
  );
}
const isReady = (s: RateState): s is ReadyState => !!s.result;

function VerdictActions({
  state,
  write,
}: {
  state: ReadyState;
  write: () => void;
}) {
  const { save } = useWorkspace();
  switch (state.result.verdict) {
    case "now":
      return <Button onClick={write}>Write the rate request</Button>;
    case "improve":
      return <ButtonLink href="/repayment-lab">Plan card payments</ButtonLink>;
    case "fix":
      return <ButtonLink href="/disputes">Open the dispute</ButtonLink>;
    case "confirm":
      return (
        <>
          <ButtonLink href="/documents">Yes, add the certificate</ButtonLink>
          <Button
            variant="ghost"
            onClick={() =>
              save("Confirmed the open loan is still being repaid", (d) => {
                d.openConfirmed = true;
              })
            }
          >
            No, still repaying
          </Button>
        </>
      );
    default:
      return null;
  }
}

function Letter({ state, close }: { state: ReadyState; close: () => void }) {
  const { save, say } = useWorkspace(),
    [text, setText] = useState(() => rateLetter(state));
  return (
    <Card
      id="letter"
      title="Rate request"
      about="Read it, edit it, then send it yourself. SurePath never contacts a lender."
    >
      <textarea
        aria-label="Rate request"
        value={text}
        onChange={(e) => setText(e.target.value)}
        ref={(el) => el?.scrollIntoView({ block: "center" })}
      />
      <Actions>
        <Button
          onClick={() =>
            downloadLetter(text, "rate").catch(() =>
              say("Could not create the PDF. Try again."),
            )
          }
        >
          Download PDF
        </Button>
        <Button
          variant="ghost"
          onClick={() =>
            save("Rate request marked as sent", () => {}, "/progress")
          }
        >
          Mark as sent
        </Button>
        <Button variant="ghost" onClick={close}>
          Close
        </Button>
      </Actions>
    </Card>
  );
}

// Where the overpayment comes from: the bank's margin, or the score.
function Gap({ state }: { state: ReadyState }) {
  const x = state.result,
    total = x.spreadGap + x.scoreGap;
  if (total < 0.005)
    return (
      <Card
        id="gap"
        title="Your rate against your score"
        about={`${pct(state.rate)} is at or below the ${pct(x.fair)} typical for a score of ${state.score}.`}
      />
    );
  const parts = [
    {
      tone: "green",
      gap: x.spreadGap,
      name: "Bank margin",
      text: "You can ask for this today.",
    },
    {
      tone: "blue",
      gap: x.scoreGap,
      name: "Your score",
      text: x.next
        ? `Opens up at ${x.next[0]} or more.`
        : "You are in the top band.",
    },
  ];
  return (
    <Card
      id="gap"
      title="Why you pay more than you could"
      about="Only part of the gap depends on your score."
    >
      <div className="ends">
        <span>
          You pay <strong>{pct(state.rate)}</strong>
        </span>
        <span>
          Could reach <strong>{pct(x.nextRate)}</strong>
        </span>
      </div>
      <div className="gap" aria-hidden="true">
        {parts.map(
          (p) =>
            p.gap >= 0.005 && (
              <div key={p.tone} className={p.tone} style={{ flexGrow: (p.gap / total) * 100 }}>
                {p.gap / total > 0.3 && points(p.gap)}
              </div>
            ),
        )}
      </div>
      <ul className="legend">
        {parts.map((p) => (
          <li key={p.tone}>
            <i className={p.tone} aria-hidden="true" />
            <span>
              <strong>{p.name}</strong> {p.text}
            </span>
            <strong>{p.gap >= 0.005 ? points(p.gap) : "None"}</strong>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const DEPENDS_ON = {
  stay: "—",
  now: "Your lender",
  wait: "Your lender and score",
  both: "Your lender and score",
};

function Options({
  state,
  move,
  keep,
}: {
  state: ReadyState;
  move: (months: number) => void;
  keep: () => void;
}) {
  const x = state.result;
  return (
    <Card
      id="options"
      title="Your options"
      about="The full cost of each path until the loan ends"
    >
      <Table
        columns={["Option", "New EMI", "Depends on", "Saved, after fees"]}
        best={x.best.id}
        rows={x.paths.map((p) => ({
          key: p.id,
          cells: [
            <span key="l" className="option">
              {p.label}
              {p.id === x.best.id && <Pill tone="green">Saves most</Pill>}
            </span>,
            money(p.emi),
            DEPENDS_ON[p.id],
            p.id === "stay" ? "—" : money(p.saving),
          ],
        }))}
      />
      {x.waitLimit !== null && (
        <p className="note">
          Waiting beats asking once today only if you reach {x.next![0]} within{" "}
          {x.waitLimit >= 120 ? "10 years" : `${x.waitLimit} months`}.
        </p>
      )}
      {x.next && x.scoreGap > 0 && (
        <div className="slider" id="wait-box">
          <label htmlFor="wait">
            Months until your score reaches {x.next[0]}
            <output htmlFor="wait">{x.wait}</output>
          </label>
          <input
            id="wait"
            type="range"
            min={1}
            max={24}
            value={Math.min(24, x.wait)}
            onChange={(e) => move(+e.target.value)}
            onPointerUp={keep}
            onKeyUp={keep}
          />
          <p className="note" id="wait-source">
            {waitSource(state)}
          </p>
        </div>
      )}
    </Card>
  );
}

function Plan({ state }: { state: ReadyState }) {
  const { data, save } = useWorkspace();
  const steps = schedule(state.result, today(), {
    budget: data.budget,
    enquiries: state.latest?.enquiries || 0,
  });
  return (
    <Card id="plan" title="Your dated plan" about="What to do, and on which day">
      <ol className="steps">
        {steps.map((s) => (
          <li key={s.date + s.text}>
            <time dateTime={s.date}>{shortDate(s.date)}</time>
            <div>
              <strong>{s.text}</strong>
              <span>{s.why}</span>
            </div>
          </li>
        ))}
      </ol>
      <Actions>
        <Button
          variant="ghost"
          onClick={() =>
            save(
              "Saved the Rate-Ready plan",
              (d) => {
                d.plans = [
                  ...d.plans.filter((t) => !t.rr),
                  ...steps.map(({ text, date }) => ({
                    text,
                    date,
                    done: false,
                    rr: true,
                  })),
                ];
              },
              "/action-plan",
            )
          }
        >
          Add to action plan
        </Button>
      </Actions>
      <p className="note" id="bureau-note">
        Lenders report to bureaus as of the 9th, 16th, 23rd and last day of each
        month (RBI, from 1 July 2026). Some cards report the statement balance,
        so also pay before your statement closes.
      </p>
    </Card>
  );
}

function Numbers({ state }: { state: RateState }) {
  const { data, save } = useWorkspace(),
    [error, setError] = useState("");

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget),
      read = (k: string) => Number(form.get(k) || NaN),
      bands = DEFAULTS.bands.map(([min]): Band => [min, read("band" + min)]),
      balance = read("balance"),
      months = read("months"),
      rate = read("rate"),
      fee = Number(form.get("fee"));
    const valid =
      balance > 0 &&
      balance < 1e10 &&
      Number.isInteger(months) &&
      months >= 2 &&
      months <= 480 &&
      rate > 0 &&
      rate < 40 &&
      fee >= 0 &&
      bands.every(
        ([, r], i) => r > 0 && r < 40 && (!i || r >= bands[i - 1][1]),
      );
    if (!valid)
      return setError(
        "Check the loan details. Rates must not fall as the score gets lower.",
      );
    setError("");
    save("Updated home loan details", (d) => {
      d.rr = { ...d.rr, balance, months, rate, fee, bands };
    });
  }

  return (
    <form className="numbers" onSubmit={submit}>
      <h3>Your loan</h3>
      <div className="fields">
        <Field label="Balance ₹" name="balance" type="number" step="any" defaultValue={state.balance || ""} />
        <Field label="Months left" name="months" type="number" defaultValue={state.months || ""} />
        <Field label="Your rate %" name="rate" type="number" step="any" defaultValue={state.rate || ""} />
        <Field label="Fee per rate change ₹" name="fee" type="number" step="any" defaultValue={state.fee} />
      </div>
      <h3>Typical rate by score</h3>
      <p>
        Illustrative rates from an aggregator&rsquo;s SBI table (Dec 2026).
        Published tables disagree, and lenders also look at income, property and
        down payment.
      </p>
      <div className="fields">
        {state.bands.map(([min, r], i) => (
          <Field
            key={min}
            label={
              i === state.bands.length - 1
                ? `Below ${state.bands[i - 1][0]}, %`
                : `${min} or more, %`
            }
            name={"band" + min}
            type="number"
            step="any"
            defaultValue={r}
          />
        ))}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <Actions>
        <Button type="submit">Update</Button>
        {data.rr && (
          <Button
            variant="ghost"
            onClick={() =>
              save("Restored home loan details from the report", (d) => {
                delete d.rr;
              })
            }
          >
            Use report values
          </Button>
        )}
      </Actions>
    </form>
  );
}
