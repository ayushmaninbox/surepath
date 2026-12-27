"use client";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { rateState, readWorkspace } from "@/lib/rate-state";
import type { User, Workspace } from "@/lib/types";

export async function post(path: string, body: unknown = {}) {
  const res = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw Error(await res.text());
  return res;
}

export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export const downloadLetter = async (text: string, kind: "rate" | "dispute") =>
  download(
    await (await post("letter", { kind, text })).blob(),
    kind === "rate" ? "rate-request.pdf" : "dispute.pdf",
  );

function useProvideWorkspace(user: User, initial: Workspace) {
  const router = useRouter(),
    [data, setData] = useState(initial),
    [notice, setNotice] = useState(""),
    timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const say = useCallback((text: string) => {
    setNotice(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(""), 3500);
  }, []);

  // Changes a copy, saves it, then shows it. A failed save changes nothing.
  async function save(
    message: string,
    change: (draft: Workspace) => void,
    goTo?: string,
  ) {
    const draft = structuredClone(data);
    change(draft);
    draft.events.unshift(new Date().toLocaleString("en-IN") + " · " + message);
    try {
      await post("save", draft);
    } catch {
      return say("Could not save. Check that the app is still running.");
    }
    setData(draft);
    say(message);
    if (goTo) router.push(goTo);
  }

  const derived = useMemo(
    () => ({ ...readWorkspace(data), rate: rateState(data) }),
    [data],
  );
  return { user, data, setData, save, say, notice, ...derived };
}

const Context = createContext<ReturnType<typeof useProvideWorkspace> | null>(
  null,
);
export const useWorkspace = () => useContext(Context)!;

export function WorkspaceProvider({
  user,
  initial,
  children,
}: {
  user: User;
  initial: Workspace;
  children: ReactNode;
}) {
  const value = useProvideWorkspace(user, initial);
  return (
    <Context value={value}>
      {children}
      <div className="toast" role="status" data-show={!!value.notice}>
        {value.notice}
      </div>
    </Context>
  );
}
