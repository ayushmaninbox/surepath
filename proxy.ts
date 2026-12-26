import { NextResponse, type NextRequest } from "next/server";

// The app is local only. Refuse other hosts and requests sent from other sites.
const HOST = "127.0.0.1:3177";

export function proxy(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (
    req.headers.get("host") !== HOST ||
    (origin && origin !== `http://${HOST}`)
  )
    return new NextResponse("Open http://" + HOST, { status: 403 });
  return NextResponse.next();
}
