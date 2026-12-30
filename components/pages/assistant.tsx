"use client";
import { useState } from "react";
import { pct, usage } from "@/lib/format";
import { reconcile } from "@/lib/logic";
import { nextAction, VERDICTS } from "@/lib/rate-state";
import { PageHead } from "../shell";
import { targetStatus } from "../target-check";
import { Actions, Button, Card, Row } from "../ui";
import { post, useWorkspace } from "../workspace";

export function Assistant() {
  const { user, data, cards, certs, latest, rate } = useWorkspace(),
    next = nextAction(data);
  const [text, setText] = useState(() =>
    [
      `Explain my next action: ${next.text}. Card usage: ${usage(cards)}. Enquiries: ${latest?.enquiries ?? "unknown"}.`,
      `Active cards: ${cards.length}. Monthly card budget: INR ${data.budget}.`,
      ...data.plans.filter((t) => t.target).map((t) => targetStatus(t, latest)),
      ...certs.map((c) => reconcile(c, latest)),
      rate.result &&
        `Rate check: ${VERDICTS[rate.result.verdict].label}. Current rate ${pct(rate.rate)}, typical rate for this score ${pct(rate.result.fair)}.`,
      "Give three practical steps.",
    ]
      .filter(Boolean)
      .join("\n"),
  );
  const [reply, setReply] = useState("");

  async function ask() {
    setReply("Waiting for an answer");
    try {
      setReply((await (await post("ai", { text })).json()).reply);
    } catch {
      setReply("Not available right now. The explanation above still applies.");
    }
  }

  return (
    <>
      <PageHead title="Assistant" about="Understand your findings" />
      <Card title="What your report says" about={next.text}>
        <Row label="Active card usage">{usage(cards)}</Row>
        <Row label="Cards above half their limit">
          {cards.filter((a) => a.limit && a.balance / a.limit > 0.5).length}
        </Row>
        <Row label="Recent enquiries">{latest?.enquiries ?? "Unknown"}</Row>
        <p className="note">
          Usage is what you owe divided by your card limits. A missing limit
          means it cannot be worked out.
        </p>
      </Card>
      <Card
        title="Ask AI to explain it"
        about={
          user.ai
            ? "Optional. Only the text below is sent to OpenRouter, so keep names and numbers out of it."
            : "Off. Add OPENROUTER_API_KEY to the .env file and restart to use it."
        }
      >
        <textarea
          aria-label="Text to send"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Actions>
          <Button onClick={ask} disabled={!user.ai}>
            Send this text
          </Button>
        </Actions>
        <p className="reply" role="status">
          {reply}
        </p>
      </Card>
    </>
  );
}
