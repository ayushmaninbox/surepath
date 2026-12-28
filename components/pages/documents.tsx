"use client";
import { Download, FileUp } from "lucide-react";
import { useState, type DragEvent } from "react";
import { longDate } from "@/lib/format";
import { parse } from "@/lib/logic";
import type { Draft, Report } from "@/lib/types";
import { ReportHelp } from "../report-help";
import { ReviewForm } from "../review-form";
import { PageHead } from "../shell";
import { Button, Card, Row } from "../ui";
import { useWorkspace } from "../workspace";

const SAMPLES: Record<string, { file: string; about: string }[]> = {
  Priya: [
    { file: "Closure", about: "The bank says the loan is finished" },
    { file: "Unchanged", about: "A later report, still wrong" },
    { file: "Corrected", about: "A later report, now fixed" },
  ],
  Rahul: [{ file: "Rahul", about: "His latest report" }],
  Amit: [{ file: "Amit", about: "His latest report" }],
};
type Source = { pages: string[]; key: string };

export function Documents() {
  const { user, data, certs, save } = useWorkspace(),
    [log, setLog] = useState<string[]>([]),
    [error, setError] = useState(""),
    [over, setOver] = useState(false),
    [found, setFound] = useState<{ source: Source; draft: Draft }>();

  async function read(file?: Blob) {
    if (!file) return;
    setError("");
    setLog(["Uploading to this computer"]);
    const form = new FormData();
    form.append("file", file, "source.pdf");
    try {
      const res = await fetch("/api/extract", { method: "POST", body: form });
      if (!res.ok || !res.body) throw Error(await res.text());
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let text = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        const lines = (text += value).split("\n");
        text = lines.pop()!;
        for (const line of lines) {
          const x = JSON.parse(line);
          if (typeof x === "string") setLog((all) => [...all, x]);
          else if (x.error) throw Error(x.error);
          else {
            setFound({ source: x, draft: parse(x.pages) });
            setLog([]);
            scrollTo(0, 0);
          }
        }
      }
    } catch (e) {
      setLog([]);
      setError((e as Error).message);
    }
  }
  const sample = async (name: string) =>
    read(await (await fetch(`/samples/${name}.pdf`)).blob());

  function confirm(report: Report) {
    report.key = found!.source.key;
    save(
      "Imported " + report.kind.toLowerCase(),
      (d) => {
        d.docs.push(report);
      },
      certs.length || report.kind === "Certificate" ? "/disputes" : "/overview",
    );
  }

  if (found)
    return (
      <>
        <PageHead
          title="Check what was read"
          about="Compare every field with your document. Leave unknown amounts blank."
        />
        <ReviewForm
          pages={found.source.pages}
          draft={found.draft}
          onConfirm={confirm}
          onCancel={() => setFound(undefined)}
        />
      </>
    );

  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    read(e.dataTransfer.files[0]);
  };
  return (
    <>
      <PageHead title="Documents" about="Import and review credit files" />
      <Card>
        <label
          className="drop"
          data-over={over}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={drop}
        >
          <FileUp aria-hidden="true" />
          <strong>Drop a PDF here, or choose a file</strong>
          <span>Up to 12 MB. Scanned pages work too. Stays on this computer.</span>
          <input
            type="file"
            accept=".pdf"
            onChange={(e) => {
              read(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        <div role="status" className="log">
          {log.map((x, i) => (
            <p key={i}>{x}</p>
          ))}
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <ReportHelp />
      </Card>
      {user.demo && (
        <Card
          title="Sample documents"
          about="Click one to read its real PDF. Reset in Settings to start again."
          id="samples"
        >
          <ul className="samples">
            {SAMPLES[user.name].map((s) => (
              <li key={s.file}>
                <span>
                  <strong>{s.file}</strong>
                  <small>{s.about}</small>
                </span>
                <a
                  className="icon-btn"
                  download
                  href={`/samples/${s.file}.pdf`}
                >
                  <Download aria-hidden="true" />
                  <span className="sr">Download {s.file}</span>
                </a>
                <Button variant="ghost" onClick={() => sample(s.file)}>
                  Read <span className="sr">{s.file}</span>
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Card title="Saved documents">
        {data.docs.length ? (
          data.docs.map((x, i) => (
            <Row key={i} label={longDate(x.date)} note={x.kind}>
              {x.key ? (
                <a href={`/api/file/${x.key}`}>Download PDF</a>
              ) : (
                <span className="dim">Demo record</span>
              )}
            </Row>
          ))
        ) : (
          <p>Nothing saved yet.</p>
        )}
      </Card>
    </>
  );
}
