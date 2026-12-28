"use client";
import { shortDate } from "@/lib/format";
import { Card, ButtonLink, Row } from "./ui";
import { useWorkspace } from "./workspace";

// Older scores for the fictional borrowers, so the chart has a story to show.
const DEMO_HISTORY: Record<string, number[]> = {
  Priya: [722, 735, 732, 704, 698, 690],
  Rahul: [687, 705, 698, 720, 741],
  Amit: [746, 750, 767, 759, 776, 782],
};
const LEFT = 42,
  WIDTH = 510,
  TOP = 24,
  HEIGHT = 132;

export function ScoreChart() {
  const { user, reports } = useWorkspace();
  let series = reports.flatMap((r) =>
    r.score ? [{ date: r.date, score: r.score }] : [],
  );
  if (user.demo && reports.length)
    series = [
      ...DEMO_HISTORY[user.name]
        .map((score, i) => ({
          date: `2026-${String(6 + i).padStart(2, "0")}-15`,
          score,
        }))
        .filter((x) => x.date < reports[0].date),
      ...series,
    ];
  series = series.slice(-7);

  if (series.length < 2)
    return (
      <Card title="Score history" about="Two reports are needed for a chart">
        {series.map((x) => (
          <Row key={x.date} label={shortDate(x.date)}>
            {x.score}
          </Row>
        ))}
        <ButtonLink href="/documents" variant="ghost">
          Add another report
        </ButtonLink>
      </Card>
    );

  const scores = series.map((x) => x.score),
    low = Math.min(...scores) - 12,
    high = Math.max(...scores) + 12,
    dots = series.map((p, i) => ({
      ...p,
      x: LEFT + (i * WIDTH) / (series.length - 1),
      y: TOP + ((high - p.score) * HEIGHT) / (high - low),
    })),
    line = dots.map((p) => `${p.x} ${p.y}`).join(" L"),
    floor = TOP + HEIGHT;
  return (
    <Card
      title="Score history"
      about={`${user.demo ? "Illustrative demo history" : "From saved reports"}, last ${series.length} scores`}
    >
      <svg
        className="chart"
        viewBox="0 0 586 190"
        role="img"
        aria-label={
          "Scores: " + dots.map((p) => `${shortDate(p.date)} ${p.score}`).join(", ")
        }
      >
        <defs>
          {/* Eased stops, so the fill fades without a hard edge */}
          <linearGradient id="fade" x2="0" y2="1">
            {[0.26, 0.19, 0.1, 0.03, 0].map((opacity, i) => (
              <stop key={i} offset={i / 4} stopColor="#ff8b3e" stopOpacity={opacity} />
            ))}
          </linearGradient>
        </defs>
        {[0, 1, 2, 3].map((i) => (
          <path key={i} className="grid-line" d={`M${LEFT} ${TOP + i * 44}h${WIDTH}`} />
        ))}
        <path d={`M${LEFT} ${floor} L${line} L${LEFT + WIDTH} ${floor}Z`} fill="url(#fade)" />
        <path className="line" d={`M${line}`} />
        {dots.map((p, i) => (
          <g key={p.date} className={(series.length - 1 - i) % 2 ? "odd" : undefined}>
            <circle cx={p.x} cy={p.y} r="4" />
            <text x={p.x} y={p.y - 11} className="value">
              {p.score}
            </text>
            <text x={p.x} y="184">
              {shortDate(p.date)}
            </text>
          </g>
        ))}
      </svg>
    </Card>
  );
}
