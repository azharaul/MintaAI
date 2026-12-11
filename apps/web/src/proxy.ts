import { NextResponse, type NextRequest } from "next/server";
import { validateLocalApiRequest } from "@/lib/server/http";

export function proxy(request: NextRequest): NextResponse {
  const validation = validateLocalApiRequest({
    method: request.method,
    host: request.headers.get("host") ?? (request.nextUrl.host || null),
    origin: request.headers.get("origin"),
    secFetchSite: request.headers.get("sec-fetch-site"),
  });

  if (!validation.ok) {
    return NextResponse.json(
      {
        error: {
          code: validation.code,
          message: validation.message,
        },
      },
      { status: validation.status },
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
