# SurePath · Rate-Ready

Tells a home loan borrower whether to ask for a lower rate now, or fix their credit first.

Built with Next.js 16, React 19, TypeScript and PostgreSQL.

## Run

Double-click `Start SurePath.command`, or run `npm run build`, then `npm start`, and open http://127.0.0.1:3177. Use `npm run dev` while editing. After editing, build again before you use the launcher.

Needs Node 25 and PostgreSQL 16. On a new machine, run `npm ci` and `createdb surepath` first. Tables are created automatically. Logins end when the server restarts.

## How it works

1. Import a credit report PDF. Text is read locally, with OCR for scanned pages. You confirm every field.
2. `lib/rate-ready.ts` splits the rate gap in two: the bank margin you can ask about today, and the part that needs a higher score band.
3. It compares four options over the remaining loan, after fees: do nothing, ask now, wait then ask, or ask now and again later.
4. It gives one next step, a dated plan and an editable rate request.

The engine is plain maths. It never predicts a score, and AI never decides the answer.

| Path | Purpose |
|---|---|
| `lib/rate-ready.ts` | Decision engine and reporting dates |
| `lib/rate-state.ts` | Prepares saved data for the engine, and puts the answer into words |
| `lib/logic.ts` | PDF field parser, EMI, card allocation, closure matching |
| `lib/queue.ts` | Ranks borrowers for the adviser queue |
| `lib/server/` | Database, logins and demo data |
| `app/(app)/` | One folder per page |
| `app/api/` | Server routes: login, saving, PDF reading, letters, optional AI |
| `components/` | What you see on screen |
| `app/globals.css` | The design system: colours, type, layout |

## Tests

- `npm test`: engine tests, plus the full demo journey. The app must be running.
- `npm run typecheck`: TypeScript checks.
- `npm run test:safari`: browser checks. Turn on Safari > Settings > Developer > Allow remote automation first.

## Limits

- Use fictional data. The database is not encrypted, and demo profiles are shared on this machine.
- Rates by score band are illustrative and editable. They come from an aggregator's SBI table (Dec 2026). Real offers also depend on income, property and down payment.
- Savings compare total payments at today's rates, with the remaining tenure unchanged. Floating rates will move.
- The 30% card usage target is a rule of thumb. The payment estimate assumes no new spending.
- The PDF parser is built for the sample layout. Other reports may need manual entry.
- Nothing is sent to a lender or bureau.
- Optional AI uses OpenRouter with `OPENROUTER_API_KEY` in `.env`. Only the text shown on screen is sent.
