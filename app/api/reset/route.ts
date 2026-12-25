import { query } from "@/lib/server/db";
import { seed } from "@/lib/server/seed";
import { withUser } from "@/lib/server/session";

export const POST = withUser(async (_req, user) => {
  const data = seed(user.name);
  await query("delete from files where owner=$1", user.name);
  await query("update profiles set data=$1 where name=$2", data, user.name);
  return Response.json(data);
});
