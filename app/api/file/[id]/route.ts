import { query } from "@/lib/server/db";
import { withUser } from "@/lib/server/session";

export const GET = withUser<{ params: Promise<{ id: string }> }>(
  async (_req, user, { params }) => {
    const [file] = await query<{ bytes: Buffer }>(
      "select bytes from files where owner=$1 and id=$2",
      user.name,
      (await params).id,
    );
    if (!file) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(file.bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="source.pdf"',
      },
    });
  },
);
