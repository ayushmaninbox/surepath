"use client";
import { ArrowRight, ArrowLeftRight, Upload } from "lucide-react";
import { longDate, money, sum, usage } from "@/lib/format";
import { NAMES, nextAction, type ReadyState } from "@/lib/rate-state";
import { ScoreChart } from "../score-chart";
import { PageHead } from "../shell";
import { ButtonLink, Card, Pill, Row, Stat, Table } from "../ui";
import { VerdictCard } from "../verdict-card";
import { useWorkspace } from "../workspace";

export function Overview() {
  const { user, latest, previous, reports, cards, rate } = useWorkspace();
  const head = (
    <PageHead
      title={`Welcome back, ${user.name}`}
      about={
        latest
          ? `${NAMES[user.name] ?? user.name}, report dated ${longDate(latest.date)}`
          : "No report yet"
      }
    >
      <ButtonLink href="/report-changes" variant="ghost">
        <ArrowLeftRight aria-hidden="true" /> Compare
      </ButtonLink>
      <ButtonLink href="/documents">
        <Upload aria-hidden="true" /> Upload report
      </ButtonLink>
    </PageHead>
  );
  if (!latest)
    return (
      <>
        {head}
        <Card
          title="Start with a report"
          about="Import a credit report PDF. You check every field before it is saved."
        >
          <ButtonLink href="/documents">Add a document</ButtonLink>
        </Card>
      </>
    );

  const change =
    previous?.score && latest.score ? latest.score - previous.score : null;
  return (
    <>
      {head}
      {rate.result && (
        <VerdictCard state={rate as ReadyState}>
          <ButtonLink href="/rate-ready">
            See why <ArrowRight aria-hidden="true" />
          </ButtonLink>
        </VerdictCard>
      )}
      <div className="stats">
        <Stat
          label="Credit score"
          value={latest.score ?? "—"}
          note={
            change === null
              ? "Out of 900"
              : change === 0
                ? "No change since last report"
                : `${change > 0 ? "Up" : "Down"} ${Math.abs(change)} since last report`
          }
        />
        <Stat
          label="Outstanding"
          value={money(sum(latest.accounts, (a) => a.balance))}
          note="Across all accounts"
        />
        <Stat
          label="Active accounts"
          value={latest.accounts.filter((a) => a.status === "Active").length}
          note={`${latest.accounts.length} reported`}
        />
        <Stat
          label="Card usage"
          value={usage(cards)}
          note={cards.length ? `${cards.length} active cards` : "No active cards"}
        />
      </div>
      <div className="split">
        <ScoreChart />
        <NextStep />
      </div>
      <Card title="Credit accounts">
        <Table
          columns={["Lender", "Type", "Status", "Limit", "Outstanding"]}
          rows={latest.accounts.map((a) => ({
            key: a.bank + a.num,
            cells: [
              <span key="b">
                <strong>{a.bank}</strong> <span className="dim">••{a.num}</span>
              </span>,
              a.type,
              <Pill key="s" tone={a.status === "Active" ? "plain" : "green"}>
                {a.status}
              </Pill>,
              a.limit ? money(a.limit) : "—",
              money(a.balance),
            ],
          }))}
        />
      </Card>
      <Card title="Report history">
        {reports.map((r) => (
          <Row key={r.date + r.key} label={longDate(r.date)}>
            {r.score ?? "—"}
          </Row>
        ))}
      </Card>
    </>
  );
}

function NextStep() {
  const { data, cards } = useWorkspace(),
    { text, href } = nextAction(data);
  const highest = cards
    .filter((a) => a.limit)
    .sort((a, b) => b.balance / b.limit! - a.balance / a.limit!)[0];
  const [why, action] = {
    "/repayment-lab": [
      highest
        ? `${highest.bank} has the highest card usage at ${usage([highest])}. See how your ${money(data.budget)} budget changes each balance.`
        : "Add card limits to compare payment options.",
      "Plan payments",
    ],
    "/rate-ready": [
      "See whether your rate fits your score, and what to ask your lender for.",
      "Compare rates",
    ],
    "/disputes": [
      "Compare account numbers, dates and balances before you request a correction.",
      "Check evidence",
    ],
    "/progress": [
      "The latest report confirms the closure. See the record on your timeline.",
      "View progress",
    ],
    "/documents": [
      "Match the loan to a closure certificate and check the outstanding amount.",
      "Open documents",
    ],
  }[href]!;
  return (
    <Card title="Do this next" about="Based on your latest report">
      <h3>{text}</h3>
      <p>{why}</p>
      <div className="actions">
        <ButtonLink href={href}>
          {action} <ArrowRight aria-hidden="true" />
        </ButtonLink>
        <ButtonLink href="/assistant" variant="ghost">
          Explain
        </ButtonLink>
      </div>
    </Card>
  );
}
