"use client";
import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { NAMES } from "@/lib/rate-state";
import { ReportHelp } from "./report-help";
import { Button, Field, Logo } from "./ui";
import { post } from "./workspace";

const STORY: Record<string, { score: number; text: string }> = {
  Priya: { score: 681, text: "A repaid loan still shows as open" },
  Rahul: { score: 712, text: "Card balances just jumped" },
  Amit: { score: 790, text: "Paying 8.6% on a home loan" },
};

export function Gate() {
  const [own, setOwn] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState("");

  async function enter(body: object, goTo: string, id: string) {
    setBusy(id);
    setError("");
    try {
      await post("login", body);
      location.assign(goTo); // full load, so no other profile's data is kept
    } catch (e) {
      setError((e as Error).message);
      setBusy("");
    }
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget),
      button = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement,
      create = button?.value !== "sign-in",
      name = String(form.get("name"));
    if (name in NAMES) return setError("Choose a username other than a demo name.");
    enter(
      { name, password: form.get("password"), create },
      create ? "/documents" : "/overview",
      "own",
    );
  }

  return (
    <div className="gate">
      <div className="stripes" aria-hidden="true" />
      <header>
        <Logo />
      </header>
      <main>
        <h1>
          Ask for a lower home loan rate now, or fix your credit first?
        </h1>
        <p>
          Two people with the same score can pay very different rates. SurePath
          shows which part you can change today.
        </p>
        <section className="window">
          {own ? (
            <>
              <div className="window-bar">
                <h2>Your own report</h2>
                <button className="text-btn" onClick={() => setOwn(false)}>
                  <ArrowLeft aria-hidden="true" /> Back to profiles
                </button>
              </div>
              <form className="own" onSubmit={submit}>
                <p>
                  Create a login for this computer, then upload your report. Use
                  the same details to open it again.
                </p>
                <div className="fields two">
                  <Field label="Username" name="name" autoComplete="username" required />
                  <Field
                    label="Password, 8 or more characters"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                  />
                </div>
                <div className="actions">
                  <Button type="submit" value="create" disabled={!!busy}>
                    Continue to upload
                  </Button>
                  <Button type="submit" value="sign-in" variant="ghost" disabled={!!busy}>
                    Sign in
                  </Button>
                </div>
                <ReportHelp />
              </form>
            </>
          ) : (
            <>
              <div className="window-bar">
                <h2>Pick a borrower</h2>
                <span>Fictional demo data</span>
              </div>
              <ul className="choices">
                {Object.entries(NAMES).map(([id, name]) => (
                  <li key={id}>
                    <button
                      disabled={!!busy}
                      onClick={() => enter({ name: id }, "/overview", id)}
                    >
                      <span className="score">
                        <b>{STORY[id].score}</b> score
                      </span>
                      <strong>{name}</strong>
                      <span>{STORY[id].text}</span>
                      <em>
                        {busy === id ? "Opening" : "Open demo"}
                        <ArrowRight aria-hidden="true" />
                      </em>
                    </button>
                  </li>
                ))}
                <li>
                  <button disabled={!!busy} onClick={() => setOwn(true)}>
                    <span className="score">
                      <Plus aria-hidden="true" />
                    </span>
                    <strong>Add your own</strong>
                    <span>Use your own credit report</span>
                    <em>
                      Get started
                      <ArrowRight aria-hidden="true" />
                    </em>
                  </button>
                </li>
              </ul>
            </>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
