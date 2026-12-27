import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Shell } from "@/components/shell";
import { WorkspaceProvider } from "@/components/workspace";
import { currentUser, loadWorkspace } from "@/lib/server/session";

// Runs on the server: checks the login and loads the saved workspace once.
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await currentUser(),
    data = user && (await loadWorkspace(user.name));
  if (!data) redirect("/");
  const narrow = (await cookies()).get("narrow")?.value === "1";
  return (
    <WorkspaceProvider user={user} initial={data}>
      <Shell startNarrow={narrow}>{children}</Shell>
    </WorkspaceProvider>
  );
}
