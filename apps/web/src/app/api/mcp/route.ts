import { NextResponse } from "next/server";
import { getServices } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export async function GET() {
  const { agents } = await getServices();
  const listResp = await agents.handleMcpRequest({
    jsonrpc: "2.0",
    id: "discovery",
    method: "tools/list",
  });
  return NextResponse.json({
    server: "mintaai-mcp",
    protocolVersion: "2024-11-05",
    transport: "http-jsonrpc-2.0",
    endpoint: "/api/mcp",
    tools: (listResp.result as { tools?: unknown[] } | undefined)?.tools ?? [],
  });
}

export async function POST(req: Request) {
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error: invalid JSON" },
      },
      { status: 400 },
    );
  }

  try {
    const { agents } = await getServices();
    const response = await agents.handleMcpRequest(payload);
    if (response === null) {
      return new NextResponse(null, { status: 202 });
    }
    return NextResponse.json(response);
  } catch {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32603, message: "Internal error" },
      },
      { status: 500 },
    );
  }
}
