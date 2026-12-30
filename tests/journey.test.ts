// The full demo journey on the running app: npm start, then npm test.
import assert from "node:assert/strict";
import { test } from "node:test";
import { parse } from "../lib/logic.ts";
import { rateState } from "../lib/rate-state.ts";
import { seed } from "../lib/server/seed.ts";
import type { Report, Workspace } from "../lib/types.ts";
import { Pool } from "pg";

const BASE = "http://127.0.0.1:3177";

test("demo journeys on the running app", async () => {
  const db = new Pool({ host: "/tmp", database: "surepath" }),
    before = (await db.query("select name, data from profiles")).rows,
    oldFiles = (await db.query("select id from files")).rows.map((x) => x.id);
  let cookie = "";
  const call = async (path: string, body?: unknown) => {
    const form = body instanceof FormData;
    const res = await fetch(BASE + path, {
      redirect: "manual",
      headers: { cookie, ...(body && !form ? { "Content-Type": "application/json" } : {}) },
      ...(body ? { method: "POST", body: form ? body : JSON.stringify(body) } : {}),
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    return res;
  };
  const page = async (path: string) =>
      (await (await call(path)).text()).replaceAll("<!-- -->", ""),
    login = async (name: string) => {
      assert.equal((await call("/api/login", { name })).status, 200);
      await call("/api/reset", {});
    };
  // Reads a sample PDF the way the browser does, then saves it.
  const read = async (name: string) => {
    const form = new FormData();
    form.append("file", await (await call(`/samples/${name}.pdf`)).blob());
    const lines = (await (await call("/api/extract", form)).text()).trim().split("\n");
    const { pages, key } = JSON.parse(lines.at(-1)!);
    return { ...parse(pages), key } as Report;
  };

  try {
    // Nobody gets in without a login, or from another site.
    assert.equal((await call("/overview")).status, 307);
    assert.equal((await call("/api/save", { docs: [], plans: [] })).status, 401);
    const foreign = await fetch(BASE + "/api/login", {
      method: "POST",
      headers: { origin: "https://example.com" },
    });
    assert.equal(foreign.status, 403);

    await login("Priya");
    const data: Workspace = seed("Priya");
    assert.match(await page("/rate-ready"), /Confirm one loan first/);
    for (const [name, answer, status] of [
      ["Closure", /Fix your report first/, /Review discrepancy/],
      ["Unchanged", /Fix your report first/, /Review discrepancy/],
      ["Corrected", /Ask now/, /Verified/],
    ] as const) {
      data.docs.push(await read(name));
      assert.equal((await call("/api/save", data)).status, 200);
      assert.match(await page("/rate-ready"), answer);
      assert.match(await page("/disputes"), status);
    }
    const file = await call("/api/file/" + data.docs.at(-1)!.key);
    assert.equal(file.headers.get("content-type"), "application/pdf");

    await login("Rahul");
    assert.deepEqual((await read("Rahul")).accounts.length, 4);
    const rahul = await page("/rate-ready");
    assert.match(rahul, /Improve first/);
    assert.match(rahul, /You scored 754/);
    assert.match(await page("/repayment-lab"), /44\.35%/);

    await login("Amit");
    assert.equal((await call("/api/file/" + data.docs.at(-1)!.key)).status, 404);
    const amit = await page("/rate-ready");
    assert.match(amit, /Ask your lender for 7\.65%/);
    assert.match(amit, /43,708/);
    assert.equal((await read("Amit")).score, rateState(seed("Amit")).score);
    const letter = await call("/api/letter", { kind: "rate", text: "Dear bank" });
    assert.equal((await letter.text()).slice(0, 5), "%PDF-");
    const queue = await page("/adviser-queue");
    assert.equal(queue.match(/data-label="Borrower"/g)?.length, 8);
  } finally {
    for (const { name, data } of before)
      await db.query("update profiles set data=$1 where name=$2", [data, name]);
    await db.query("delete from files where not (id = any($1))", [oldFiles]);
    await db.end();
  }
});
