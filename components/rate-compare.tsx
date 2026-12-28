"use client";
import { useState } from "react";
import { money } from "@/lib/format";
import { emi } from "@/lib/logic";
import { Actions, Button, Field, Row, Stat } from "./ui";
import { useWorkspace } from "./workspace";

const LABELS = ["Principal ₹", "Years", "Current %", "Alternative %", "Fees ₹"];

export function RateCompare() {
  const { data, latest, save } = useWorkspace(),
    home = latest?.accounts.find((a) => a.type === "Mortgage"),
    [values, setValues] = useState(
      data.loan ?? [home?.balance || 5000000, 20, 8.6, 7.9, 15000],
    );
  const [principal, years, current, other, fee] = values,
    months = years * 12,
    valid =
      principal > 0 &&
      years > 0 &&
      years <= 50 &&
      Number.isInteger(months) &&
      current >= 0 &&
      other >= 0 &&
      fee >= 0;
  return (
    <div className="numbers">
      <p>
        Illustrative rates only. Assumes equal remaining terms, monthly payments
        and an upfront switching fee.
      </p>
      <div className="fields">
        {LABELS.map((label, i) => (
          <Field
            key={label}
            label={label}
            type="number"
            step="any"
            defaultValue={values[i]}
            onChange={(e) =>
              setValues(values.with(i, e.target.valueAsNumber))
            }
          />
        ))}
      </div>
      {valid ? (
        <Result {...{ principal, months, current, other, fee }} />
      ) : (
        <p className="error" role="alert">
          Check these numbers. Years must give whole months, up to 50 years.
        </p>
      )}
      <Actions>
        <Button
          variant="ghost"
          disabled={!valid}
          onClick={() =>
            save("Saved loan comparison", (d) => {
              d.loan = values;
            })
          }
        >
          Save comparison
        </Button>
      </Actions>
    </div>
  );
}

function Result({
  principal,
  months,
  current,
  other,
  fee,
}: Record<"principal" | "months" | "current" | "other" | "fee", number>) {
  const before = emi(principal, current, months),
    after = emi(principal, other, months),
    saved = before - after;
  let left = principal;
  const rows = Array.from({ length: months }, (_, i) => {
    const interest = (left * other) / 1200;
    left += interest - after;
    return { month: i + 1, interest, left: Math.max(0, left) };
  });
  return (
    <>
      <div className="stats three">
        <Stat label="Current EMI" value={money(before)} note="a month" />
        <Stat label="Alternative EMI" value={money(after)} note="a month" />
        <Stat
          label="Net difference"
          value={money(months * saved - fee)}
          note={
            saved > 0 && fee <= saved * months
              ? `Fee recovered in ${Math.ceil(fee / saved)} months`
              : "The fee is not recovered"
          }
        />
      </div>
      <details>
        <summary>Balance left on the alternative loan</summary>
        <div className="scroll">
          {rows.map((r) => (
            <Row
              key={r.month}
              label={`Month ${r.month}`}
              note={`Interest ${money(r.interest)}`}
            >
              {money(r.left)}
            </Row>
          ))}
        </div>
      </details>
    </>
  );
}
