import { randomUUID } from "node:crypto";
import { PDFParse } from "pdf-parse";
import type { Worker } from "tesseract.js";
import { query } from "@/lib/server/db";
import { withUser } from "@/lib/server/session";

const MAX_BYTES = 12e6,
  MAX_PAGES = 45;

// Reads a PDF page by page and streams progress, one JSON value per line.
export const POST = withUser(async (req, user) => {
  const file = (await req.formData()).get("file");
  if (!(file instanceof File) || file.size > MAX_BYTES)
    return new Response("Choose a PDF up to 12 MB.", { status: 400 });
  const bytes = Buffer.from(await file.arrayBuffer());

  const encoder = new TextEncoder();
  let open = true;
  const stream = new ReadableStream({
    cancel() {
      open = false;
    },
    async start(controller) {
      const send = (x: unknown) => {
        if (open) controller.enqueue(encoder.encode(JSON.stringify(x) + "\n"));
      };
      let pdf: PDFParse | undefined, ocr: Worker | undefined;
      try {
        send("Reading the PDF on this computer");
        pdf = new PDFParse({ data: new Uint8Array(bytes) });
        const { total } = await pdf.getInfo();
        if (total > MAX_PAGES) throw Error("Too many pages");
        const pages: string[] = [];
        for (let i = 1; i <= total; i++) {
          send(`Reading page ${i} of ${total}`);
          let { text } = (await pdf.getText({ partial: [i] })).pages[0];
          // Almost no text means the page is a picture, so read it with OCR.
          if (text.trim().length < 25) {
            send(`Page ${i} is a picture. Reading it with OCR`);
            ocr ??= await startOcr();
            const shot = await pdf.getScreenshot({ partial: [i], scale: 1.7 });
            const image = Buffer.from(shot.pages[0].data);
            text = (await ocr.recognize(image)).data.text;
          }
          pages.push(text);
        }
        const key = randomUUID();
        await query("insert into files values($1, $2, $3)", key, user.name, bytes);
        send({ pages, key });
      } catch (e) {
        console.error("extract", (e as Error).message);
        send({
          error: "Could not read this PDF. Try an unlocked one, up to 45 pages.",
        });
      } finally {
        await ocr?.terminate();
        await pdf?.destroy();
        if (open) controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson" },
  });
});

async function startOcr() {
  const { createWorker } = await import("tesseract.js"),
    path = await import("node:path");
  return createWorker("eng", 1, {
    langPath: path.join(
      process.cwd(),
      "node_modules/@tesseract.js-data/eng/4.0.0",
    ),
    cacheMethod: "none",
  });
}
