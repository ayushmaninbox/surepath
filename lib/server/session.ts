import { cookies } from "next/headers";
import type { User, Workspace } from "../types.ts";
import { query } from "./db.ts";
import { isDemo } from "./seed.ts";

// Logins live in memory, so they end when the server restarts.
const store = globalThis as unknown as { sessions?: Map<string, string> };
const sessions = (store.sessions ??= new Map());
const COOKIE = "sp";

export async function signIn(name: string) {
  const token = crypto.randomUUID();
  sessions.set(token, name);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "strict" });
}

export async function signOut() {
  const jar = await cookies();
  sessions.delete(jar.get(COOKIE)?.value ?? "");
  jar.delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const name = sessions.get((await cookies()).get(COOKIE)?.value ?? "");
  return name
    ? { name, demo: isDemo(name), ai: !!process.env.OPENROUTER_API_KEY }
    : null;
}

export async function loadWorkspace(name: string) {
  const [row] = await query<{ data: Workspace }>(
    "select data from profiles where name=$1",
    name,
  );
  return row?.data ?? null;
}

// Wraps an API route so that it only runs for a signed-in person.
type Handler<C> = (req: Request, user: User, context: C) => Promise<Response>;
export const withUser =
  <C>(handler: Handler<C>) =>
  async (req: Request, context: C) => {
    const user = await currentUser();
    if (!user) return new Response("Please sign in again.", { status: 401 });
    try {
      return await handler(req, user, context);
    } catch (e) {
      console.error((e as Error).name);
      return new Response("Request failed. Check your inputs.", {
        status: 400,
      });
    }
  };
