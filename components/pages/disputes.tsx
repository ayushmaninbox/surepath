"use client";
import { useState } from "react";
import { longDate } from "@/lib/format";
import { match, reconcile } from "@/lib/logic";
import type { Report } from "@/lib/types";
import { AccountRows } from "../account-rows";
import { PageHead } from "../shell";
import { Actions, Button, ButtonLink, Card, Pill } from "../ui";
import { downloadLetter, useWorkspace } from "../workspace";

export function Disputes() {
  const { certs } = useWorkspace();
  return (
    <>
      <PageHead
        title="Disputes"
        about="Check that repaid loans show as closed in your report"
      />
      {certs.length ? (
        certs.map((c, i) => <Case key={c.key ?? i} cert={c} />)
      ) : (
        <Card
          title="Check a paid-off loan"
          about="Import the closure certificate your bank gave you, and compare it with your report."
        >
          <ButtonLink href="/documents">Import a certificate</ButtonLink>
        </Card>
      )}
    </>
  );
}

const ABOUT: Record<string, string> = {
  Verified: "The latest report confirms the closure. Nothing more to do.",
  "Review discrepancy":
    "The two papers do not match. Check the identity, the dates and possible reporting delays before you ask for a correction.",
};

function Case({ cert }: { cert: Report }) {
  const { latest, data, save, say } = useWorkspace(),
    status = reconcile(cert, latest),
    wrong = status === "Review discrepancy",
    filed = data.cases[cert.key!],
    [text, setText] = useState<string>();

  return (
    <Card
      title={status}
      about={ABOUT[status] ?? "Check that both papers are about the same loan."}
      action={
        <Pill tone={status === "Verified" ? "green" : "amber"}>
          {status === "Verified" ? "Done" : filed ? "Sent, waiting" : "Needs action"}
        </Pill>
      }
    >
      <div className="halves papers">
        <section>
          <h3>Certificate, {longDate(cert.date)}</h3>
          <AccountRows report={cert} />
        </section>
        <section>
          <h3>Latest report{latest && ", " + longDate(latest.date)}</h3>
          {latest ? <AccountRows report={latest} /> : <p>Missing</p>}
        </section>
      </div>
      {wrong && filed && (
        <p className="note">
          You marked this as sent. Follow up if it is still wrong in the next
          report.
        </p>
      )}
      {status !== "Verified" && (
        <Actions>
          {wrong && (
            <Button onClick={() => setText(filed || disputeLetter(cert, latest!))}>
              Review the letter
            </Button>
          )}
          <ButtonLink href="/documents" variant="ghost">
            {wrong ? "Add a newer report" : "Review documents"}
          </ButtonLink>
        </Actions>
      )}
      {wrong && text !== undefined && (
        <div id="letter">
          <textarea
            aria-label="Correction request"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <Actions>
            <Button
              onClick={() =>
                downloadLetter(text, "dispute").catch(() =>
                  say("Could not create the PDF. Try again."),
                )
              }
            >
              Download PDF
            </Button>
            <Button
              variant="ghost"
              onClick={() =>
                save("Correction request marked as sent", (d) => {
                  d.cases[cert.key!] = text;
                })
              }
            >
              Mark as sent
            </Button>
          </Actions>
        </div>
      )}
    </Card>
  );
}

function disputeLetter(cert: Report, report: Report) {
  const a = cert.accounts[0],
    wrong = report.accounts.find((x) => match(a, x))!;
  return `Dear ${a.bank},

Please investigate account ending ${a.num}. My closure certificate dated ${cert.date} shows no outstanding dues. The report dated ${report.date} shows ${wrong.status} with INR ${wrong.balance.toLocaleString("en-IN")} outstanding. Please correct any inaccuracies and confirm the outcome in writing.

Attachments: closure certificate and credit report.`;
}
