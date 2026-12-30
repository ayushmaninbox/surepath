import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdviserQueue } from "@/components/pages/adviser-queue";
import { buildQueue } from "@/lib/queue";
import { query } from "@/lib/server/db";
import { DEMO } from "@/lib/server/seed";
import { currentUser } from "@/lib/server/session";
import type { Workspace } from "@/lib/types";

export const metadata: Metadata = { title: "Adviser queue" };

// Fictional borrowers only. Private workspaces are never listed.
export default async function Page() {
  const user = await currentUser();
  if (!user?.demo) redirect("/overview");
  const saved = await query<{ name: string; data: Workspace }>(
    "select name, data from profiles where name = any($1) order by name",
    DEMO,
  );
  return <AdviserQueue rows={buildQueue(saved)} me={user.name} />;
}
