import PDFDocument from "pdfkit";
import { withUser } from "@/lib/server/session";

export const POST = withUser(async (req) => {
  const { kind, text } = await req.json(),
    title =
      kind === "rate"
        ? "Request for a lower home loan rate"
        : "Request for account review";
  const pdf = new PDFDocument({ margin: 52 }),
    parts: Buffer[] = [];
  pdf.on("data", (x) => parts.push(x));
  const done = new Promise((resolve) => pdf.on("end", resolve));
  pdf.fillColor("#7d2413").fontSize(15).text(title).moveDown(2);
  pdf
    .fillColor("#21201c")
    .fontSize(12)
    .text(String(text).slice(0, 5000), { lineGap: 5 });
  pdf.end();
  await done;
  return new Response(new Uint8Array(Buffer.concat(parts)), {
    headers: { "Content-Type": "application/pdf" },
  });
});
