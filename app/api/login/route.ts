import { randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { query } from "@/lib/server/db";
import { isDemo, seed } from "@/lib/server/seed";
import { signIn } from "@/lib/server/session";

const refuse = (text: string, status = 400) => new Response(text, { status });
const hashOf = (password: string, salt: string) =>
  scryptSync(password, salt, 64);

export async function POST(req: Request) {
  const { name, password, create } = await req.json().catch(() => ({}));
  if (typeof name !== "string" || !/^\w{2,32}$/.test(name))
    return refuse("Use 2 to 32 letters, digits or underscores for the username.");

  if (!isDemo(name)) {
    if (typeof password !== "string" || password.length < 8)
      return refuse("Use 8 or more characters for the password.");
    const [row] = await query<{ salt: string; hash: string }>(
      "select salt, hash from profiles where name=$1",
      name,
    );
    if (!row && create) {
      const salt = randomUUID();
      await query(
        "insert into profiles values($1, $2, $3, $4)",
        name,
        salt,
        hashOf(password, salt).toString("hex"),
        seed(name),
      );
    } else if (
      !row ||
      !timingSafeEqual(hashOf(password, row.salt), Buffer.from(row.hash, "hex"))
    )
      return refuse(
        create
          ? "That username is taken. Sign in, or choose another."
          : "Username or password is wrong.",
        403,
      );
  }
  await signIn(name);
  return Response.json({ name });
}
