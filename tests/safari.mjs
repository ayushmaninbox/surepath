// Browser check of the running app, in Safari only. Usage: npm run test:safari [screenshot folder]
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const base = "http://127.0.0.1:4477",
  shots = process.argv[2],
  user = "test_" + Date.now(),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let session;
async function wd(method, url, body) {
  const res = await fetch(base + url, {
      method,
      body: body && JSON.stringify(body),
    }),
    { value } = await res.json();
  if (!res.ok) throw Error(value.error + ": " + value.message);
  return value;
}
const run = (script, ...args) =>
    wd("POST", session + "/execute/sync", { script, args }),
  text = () => run("return document.body.innerText");
async function until(what, fn) {
  for (let i = 0; i < 60; i++) {
    if (await fn().catch(() => false)) return;
    await sleep(150);
  }
  throw Error("Timed out: " + what);
}
const see = (t) =>
  until(t, async () => (await text()).toLowerCase().includes(t.toLowerCase()));
async function click(t) {
  await until("button " + t, () =>
    run(
      "const b=[...document.querySelectorAll('button,summary')].find(b=>b.innerText.trim().startsWith(arguments[0])&&b.offsetParent);if(b)b.click();return !!b",
      t,
    ),
  );
}
async function visit(title) {
  await until("page " + title, () =>
    run(
      "const a=[...document.querySelectorAll('.side-pages a')].find(a=>a.title===arguments[0]);if(a)a.click();return !!a",
      title,
    ),
  );
}
async function type(sel, v) {
  const el = Object.values(
    await wd("POST", session + "/element", {
      using: "css selector",
      value: sel,
    }),
  )[0];
  await wd("POST", `${session}/element/${el}/value`, { text: v });
}
async function shot(name) {
  if (!shots) return;
  await sleep(350);
  fs.writeFileSync(
    path.join(shots, name + ".png"),
    Buffer.from(await wd("GET", session + "/screenshot"), "base64"),
  );
}
const size = (width, height) =>
  wd("POST", session + "/window/rect", { width, height });
const noOverflow = async (where) =>
  assert.equal(
    await run("return document.documentElement.scrollWidth>innerWidth"),
    false,
    "Page scrolls sideways: " + where,
  );

(async () => {
  const driver = spawn("safaridriver", ["-p", "4477"], { stdio: "ignore" });
  try {
    await until("safaridriver", () =>
      fetch(base + "/status").then((r) => r.ok),
    );
    const s = await wd("POST", "/session", {
      capabilities: { alwaysMatch: { browserName: "safari" } },
    });
    session = "/session/" + s.sessionId;
    await size(1440, 980);
    await wd("POST", session + "/url", { url: "http://127.0.0.1:3177/" });
    await see("Pick a borrower");
    await shot("0-gate");
    for (const [name, verdict] of [
      ["Amit Verma", "Ask now"],
      ["Rahul Sharma", "Improve first"],
      ["Priya Mehta", "Confirm one loan first"],
    ]) {
      await until(name, () =>
        run(
          "const b=[...document.querySelectorAll('.choices button')].find(b=>b.innerText.includes(arguments[0]));if(b)b.click();return !!b",
          name,
        ),
      );
      await see("Welcome back");
      await see(verdict);
      await shot(name.split(" ")[0] + "-1-overview");
      await visit("Rate-Ready");
      await see("Your dated plan");
      await noOverflow(name);
      await shot(name.split(" ")[0] + "-2-rate");
      await run("scrollTo(0,document.body.scrollHeight)");
      await shot(name.split(" ")[0] + "-3-rate-end");
      if (name.startsWith("Amit")) {
        await click("Write the rate request");
        await see("Rate request");
        await shot("Amit-4-letter");
        await visit("Adviser queue");
        await see("Neha Kulkarni");
        await noOverflow("queue");
        await shot("Amit-5-queue");
      }
      if (name.startsWith("Rahul")) {
        await run(
          "const w=document.getElementById('wait');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(w,12);w.dispatchEvent(new Event('input',{bubbles:true}))",
        );
        assert.equal(
          await run("return document.querySelector('#wait-box output').textContent"),
          "12",
        );
        await size(420, 900);
        await run("scrollTo(0,0)");
        await run("document.querySelector('.top .icon-btn').click()");
        await until("phone menu", () =>
          run("return document.querySelector('.app').dataset.open==='true'"),
        );
        await run("document.querySelector('.shade').click()");
        await noOverflow("narrow window");
        await shot("Rahul-4-narrow");
        await size(1440, 980);
      }
      await run("document.querySelector('.who').click()");
      await see("Pick a borrower");
    }
    // A private workspace, with a real PDF upload.
    await run(
      "[...document.querySelectorAll('.choices button')].at(-1).click()",
    );
    await see("Your own report");
    await type("input[name=name]", user);
    await type("input[name=password]", user);
    await click("Continue to upload");
    await see("Drop a PDF here");
    await type("input[type=file]", path.resolve("public/samples/Amit.pdf"));
    await see("Check what was read");
    assert.equal(
      await run("return [...document.querySelectorAll('label')].find(l=>l.innerText.startsWith('Months left')).querySelector('input').value"),
      "240",
    );
    await click("Confirm and analyse");
    await see("Ask your lender for 7.65%");
    assert.ok(
      !(await text()).includes("Adviser queue"),
      "Private workspaces must not see the queue",
    );
    console.log("Safari checks passed");
  } catch (e) {
    console.error("Safari checks failed:", e.message);
    process.exitCode = 1;
  } finally {
    if (session) await wd("DELETE", session).catch(() => {});
    driver.kill();
    const db = new pg.Pool({ host: "/tmp", database: "surepath" });
    await db.query("delete from files where owner=$1", [user]);
    await db.query("delete from profiles where name=$1", [user]);
    await db.end();
  }
})();
