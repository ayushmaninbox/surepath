import { query } from "@/lib/server/db";
import { withUser } from "@/lib/server/session";

export const POST = withUser(async (req, user) => {
  const data = await req.json();
  if (!Array.isArray(data?.docs) || !Array.isArray(data?.plans))
    return new Response("That workspace is not valid.", { status: 400 });
  await query("update profiles set data=$1 where name=$2", data, user.name);
  return Response.json({});
});
