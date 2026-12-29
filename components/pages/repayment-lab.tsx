"use client";
import { useState } from "react";
import { money, sum, usage } from "@/lib/format";
import { allocate, type Strategy } from "@/lib/logic";
import { PageHead } from "../shell";
import { Actions, Button, ButtonLink, Card, Row } from "../ui";
import { useWorkspace } from "../workspace";

const STRATEGIES: Record<Strategy, { label: string; about: string }> = {
  Utilisation: { label: "Highest usage", about: "Best for your score" },
  Interest: { label: "Highest interest", about: "Cheapest overall" },
  Balanced: { label: "Balanced", about: "A mix of both" },
};

export function RepaymentLab() {
  const { data, cards, latest, save } = useWorkspace(),
    [budget, setBudget] = useState(data.budget),
    [mode, setMode] = useState<Strategy>("Utilisation");
  const head = (
    <PageHead
      title="Repayment lab"
      about="Split your monthly budget across your cards"
    />
  );
  if (
    !cards.length ||
    cards.some((a) => !a.limit || a.min == null || a.min > a.balance)
  )
    return (
      <>
        {head}
        <Card
          title="Card details needed"
          about="Add active cards with their limits and minimum payments. Rahul's profile has an example."
        >
          <ButtonLink href="/documents">Open documents</ButtonLink>
        </Card>
      </>
    );

  const minimum = sum(cards, (a) => a.min!),
    short = budget < minimum,
    noRate = mode !== "Utilisation" && cards.some((a) => a.apr == null);
  // Every minimum first, then the extra money by strategy.
  const pay =
    short || noRate
      ? []
      : allocate(
          cards.map((a) => ({ ...a, balance: a.balance - a.min! })),
          budget - minimum,
          mode,
        ).map((extra, i) => extra + cards[i].min!);
  const after = cards.map((a, i) => ({ ...a, balance: a.balance - pay[i] }));

  const keep = () =>
    save(
      `Saved a plan: ${STRATEGIES[mode].label.toLowerCase()} first`,
      (d) => {
        d.budget = budget;
        d.plans = [
          ...d.plans.filter((t) => !t.target),
          ...cards.flatMap((a, i) =>
            pay[i]
              ? [
                  {
                    text: `Pay ${money(pay[i])} to ${a.bank} ••${a.num}`,
                    done: false,
                    target: {
                      bank: a.bank,
                      num: a.num,
                      balance: after[i].balance,
                      date: latest!.date,
                    },
                  },
                ]
              : [],
          ),
        ];
      },
      "/action-plan",
    );

  return (
    <>
      {head}
      <Card
        id="budget-card"
        title="Monthly payment budget"
        about="What is left after living costs and savings. Includes the card minimums."
      >
        <div className="slider">
          <label htmlFor="budget">
            Available each month
            <output htmlFor="budget">{money(budget)}</output>
          </label>
          <input
            id="budget"
            type="range"
            min={0}
            max={200000}
            step={100}
            value={budget}
            onChange={(e) => setBudget(+e.target.value)}
          />
        </div>
        <fieldset className="choice">
          <legend>Where should the extra money go first?</legend>
          {(Object.keys(STRATEGIES) as Strategy[]).map((k) => (
            <label key={k}>
              <input
                type="radio"
                name="strategy"
                checked={mode === k}
                onChange={() => setMode(k)}
              />
              <strong>{STRATEGIES[k].label}</strong>
              <span>{STRATEGIES[k].about}</span>
            </label>
          ))}
        </fieldset>
      </Card>
      <Card
        id="allocation"
        title="How to split it"
        about="Minimum payments first. Then the extra, ₹100 at a time."
      >
        {short ? (
          <p className="error" role="alert">
            {money(minimum - budget)} short of the minimum payments.
          </p>
        ) : noRate ? (
          <p className="error" role="alert">
            Add the interest rate of every card to use this option.
          </p>
        ) : (
          <>
            {cards.map((a, i) => (
              <div className="usage" key={a.num}>
                <Row
                  label={`${a.bank} ••${a.num}`}
                  note={`Usage ${usage([a])} to ${usage([after[i]])}`}
                >
                  {money(pay[i])}
                </Row>
                <div className="meter" aria-hidden="true">
                  <i style={{ width: usage([a]) }} />
                  <b style={{ width: usage([after[i]]) }} />
                </div>
              </div>
            ))}
            <Row label="Overall card usage">
              {usage(cards)} to {usage(after)}
            </Row>
            <Row label="Left over">{money(budget - sum(pay, (x) => x))}</Row>
            <Actions>
              <Button onClick={keep}>Save as current plan</Button>
            </Actions>
          </>
        )}
      </Card>
    </>
  );
}
