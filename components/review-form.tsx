"use client";
import { useState } from "react";
import type { Draft, DraftAccount, Report } from "@/lib/types";
import { Actions, Button, Card, Field, Pick } from "./ui";
import { post } from "./workspace";

const TYPES = ["Card", "Loan", "Mortgage"],
  STATUSES = ["Active", "Closed"],
  AMOUNTS = [
    ["balance", "Balance ₹"],
    ["limit", "Limit ₹"],
    ["min", "Minimum ₹"],
    ["apr", "Rate %"],
    ["months", "Months left"],
  ] as const;
const isAmount = (v: unknown) => typeof v === "number" && v >= 0 && v < 1e12;

function check(d: Draft): string | null {
  if (!["Certificate", "Report"].includes(d.kind || ""))
    return "Choose whether this is a report or a certificate.";
  if (!/^\d{4}-\d\d-\d\d$/.test(d.date || "") || isNaN(Date.parse(d.date!)))
    return "Enter the date on the document.";
  if (d.score != null && !(d.score >= 300 && d.score <= 900))
    return "The score must be between 300 and 900.";
  if (d.enquiries != null && !isAmount(d.enquiries))
    return "Check the number of enquiries.";
  if (!d.accounts.length) return "Add at least one account.";
  if (d.kind === "Certificate" && d.accounts.length !== 1)
    return "A closure certificate must have exactly one account.";
  for (const [i, a] of d.accounts.entries()) {
    const bad = (what: string) => `Account ${i + 1}: ${what}`;
    if (!String(a.bank || "").trim()) return bad("enter the lender.");
    if (!/^\d{4}$/.test(String(a.num || "")))
      return bad("enter the last 4 digits.");
    if (!TYPES.includes(a.type || "")) return bad("choose a type.");
    if (!STATUSES.includes(a.status || "")) return bad("choose a status.");
    if (!isAmount(a.balance)) return bad("enter the balance.");
    if (AMOUNTS.some(([k]) => a[k] != null && !isAmount(a[k])))
      return bad("check the amounts.");
  }
  return null;
}

export function ReviewForm({
  pages,
  draft,
  onConfirm,
  onCancel,
}: {
  pages: string[];
  draft: Draft;
  onConfirm: (report: Report) => void;
  onCancel: () => void;
}) {
  const [doc, setDoc] = useState<Draft>({
      ...draft,
      accounts: draft.accounts.length ? draft.accounts : [{}],
    }),
    [error, setError] = useState("");
  const setAccounts = (accounts: DraftAccount[]) => setDoc({ ...doc, accounts }),
    change = (i: number, part: DraftAccount) =>
      setAccounts(doc.accounts.with(i, { ...doc.accounts[i], ...part })),
    number = (el: HTMLInputElement) =>
      el.value === "" ? null : el.valueAsNumber;

  function submit() {
    const problem = check(doc);
    if (problem) return setError(problem);
    onConfirm(doc as Report);
  }

  return (
    <>
      <Card title="Document">
        <div className="fields">
          <Pick
            label="Kind"
            options={["", "Report", "Certificate"]}
            value={doc.kind ?? ""}
            onChange={(e) => setDoc({ ...doc, kind: e.target.value })}
          />
          <Field
            label="Date"
            type="date"
            value={doc.date ?? ""}
            onChange={(e) => setDoc({ ...doc, date: e.target.value })}
          />
          <Field
            label="Score"
            type="number"
            value={doc.score ?? ""}
            onChange={(e) => setDoc({ ...doc, score: number(e.target) })}
          />
          <Field
            label="Enquiries"
            type="number"
            value={doc.enquiries ?? ""}
            onChange={(e) => setDoc({ ...doc, enquiries: number(e.target) })}
          />
        </div>
        <details>
          <summary>Read the text from the PDF</summary>
          {pages.map((text, i) => (
            <pre key={i}>{text}</pre>
          ))}
        </details>
      </Card>
      {doc.accounts.map((a, i) => (
        <Card
          key={i}
          title={`Account ${i + 1}`}
          action={
            doc.accounts.length > 1 && (
              <Button
                variant="ghost"
                onClick={() => setAccounts(doc.accounts.toSpliced(i, 1))}
              >
                Remove
              </Button>
            )
          }
        >
          <div className="fields">
            <Field
              label="Lender"
              value={a.bank ?? ""}
              onChange={(e) => change(i, { bank: e.target.value })}
            />
            <Field
              label="Last 4 digits"
              inputMode="numeric"
              value={a.num ?? ""}
              onChange={(e) => change(i, { num: e.target.value.trim() })}
            />
            <Pick
              label="Type"
              options={["", ...TYPES]}
              value={a.type ?? ""}
              onChange={(e) => change(i, { type: e.target.value })}
            />
            <Pick
              label="Status"
              options={["", ...STATUSES]}
              value={a.status ?? ""}
              onChange={(e) => change(i, { status: e.target.value })}
            />
            {AMOUNTS.map(([k, label]) => (
              <Field
                key={k}
                label={label}
                type="number"
                step="any"
                value={a[k] ?? ""}
                onChange={(e) => change(i, { [k]: number(e.target) })}
              />
            ))}
          </div>
        </Card>
      ))}
      <Button
        variant="ghost"
        onClick={() => setAccounts([...doc.accounts, {}])}
      >
        Add account
      </Button>
      <AiHelp
        add={(more) =>
          setAccounts([
            ...doc.accounts.filter((a) => a.bank || a.num || a.balance != null),
            ...more,
          ])
        }
      />
      <div className="save-bar">
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <Actions>
          <Button onClick={submit} id="confirm">
            Confirm and analyse
          </Button>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        </Actions>
      </div>
    </>
  );
}

// Optional help for reports the parser does not understand.
function AiHelp({ add }: { add: (accounts: DraftAccount[]) => void }) {
  const [text, setText] = useState(""),
    [status, setStatus] = useState(""),
    [found, setFound] = useState<DraftAccount[]>([]);

  async function ask() {
    setFound([]);
    if (!text.trim() || /\d{9}|@|[a-z]{5}\d{4}[a-z]/i.test(text))
      return setStatus("Paste account lines only, without any identifiers.");
    setStatus("Reading the excerpt");
    try {
      const { reply } = await (
          await post("ai", { text, kind: "extract" })
        ).json(),
        list = JSON.parse(
          reply.slice(reply.indexOf("["), reply.lastIndexOf("]") + 1),
        );
      if (!Array.isArray(list) || !list.length || list.length > 20)
        throw Error();
      setFound(
        list.map((a) =>
          Object.fromEntries(
            Object.entries(a).filter(([k, v]) =>
              ["bank", "type", "status"].includes(k)
                ? typeof v === "string" && v.length < 80
                : ["balance", "limit", "min", "apr"].includes(k) && isAmount(v),
            ),
          ),
        ),
      );
      setStatus("");
    } catch {
      setStatus("No usable answer. Enter the account details by hand.");
    }
  }

  return (
    <details>
      <summary>Fields missing? Get help from AI</summary>
      <p>
        Paste account lines only. Remove names, contact details, PAN, addresses
        and account numbers. This text goes to OpenRouter, nothing else does.
      </p>
      <textarea
        aria-label="Account lines"
        maxLength={1800}
        placeholder="Bank, account type, balance, limit, minimum payment, rate"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <Actions>
        <Button variant="ghost" onClick={ask}>
          Send excerpt
        </Button>
        {!!found.length && (
          <Button
            variant="ghost"
            onClick={() => {
              add(found);
              setFound([]);
            }}
          >
            Add {found.length} to the form
          </Button>
        )}
      </Actions>
      <p role="status">{status}</p>
      {!!found.length && <pre>{JSON.stringify(found, null, 2)}</pre>}
    </details>
  );
}
