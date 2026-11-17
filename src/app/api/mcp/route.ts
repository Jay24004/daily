import { NextRequest, NextResponse } from "next/server";
import { verifyMcpBearerToken } from "@/lib/auth/oidc";
import { MCP_TOOLS, executeMcpTool } from "@/lib/mcp/server";

export async function POST(req: NextRequest) {
  // Verify Bearer Token issued via OIDC / DCR
  const authHeader = req.headers.get("authorization");
  const auth = await verifyMcpBearerToken(authHeader);

  if (!auth.valid) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        error: {
          code: -32000,
          message: `Authentication required: ${auth.error || "Missing or invalid Bearer token"}`,
        },
      },
      {
        status: 401,
        headers: {
          "WWW-Authenticate": 'Bearer error="invalid_token"',
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  }

  try {
    const body = await req.json();
    const { id, method, params } = body;

    if (!method) {
      return NextResponse.json(
        { jsonrpc: "2.0", id: id || null, error: { code: -32600, message: "Invalid Request: missing method" } },
        { status: 400, headers: { "Access-Control-Allow-Origin": "*" } }
      );
    }

    switch (method) {
      case "initialize": {
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            result: {
              protocolVersion: "2024-11-05",
              serverInfo: {
                name: "daily-personal-tracker-mcp",
                version: "1.0.0",
              },
              capabilities: {
                tools: { listChanged: false },
              },
            },
          },
          { headers: { "Access-Control-Allow-Origin": "*" } }
        );
      }

      case "notifications/initialized": {
        return new NextResponse(null, {
          status: 204,
          headers: { "Access-Control-Allow-Origin": "*" },
        });
      }

      case "ping": {
        return NextResponse.json(
          { jsonrpc: "2.0", id, result: {} },
          { headers: { "Access-Control-Allow-Origin": "*" } }
        );
      }

      case "tools/list": {
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            result: {
              tools: MCP_TOOLS,
            },
          },
          { headers: { "Access-Control-Allow-Origin": "*" } }
        );
      }

      case "tools/call": {
        const toolName = params?.name;
        const toolArgs = params?.arguments || {};

        if (!toolName) {
          return NextResponse.json(
            { jsonrpc: "2.0", id, error: { code: -32602, message: "Missing tool name in params" } },
            { status: 400, headers: { "Access-Control-Allow-Origin": "*" } }
          );
        }

        try {
          const toolResult = await executeMcpTool(toolName, toolArgs);
          return NextResponse.json(
            {
              jsonrpc: "2.0",
              id,
              result: {
                content: [
                  {
                    type: "text",
                    text: typeof toolResult === "string" ? toolResult : JSON.stringify(toolResult, null, 2),
                  },
                ],
                isError: false,
              },
            },
            { headers: { "Access-Control-Allow-Origin": "*" } }
          );
        } catch (toolErr: unknown) {
          const errorMessage = toolErr instanceof Error ? toolErr.message : "Tool execution failed";
          return NextResponse.json(
            {
              jsonrpc: "2.0",
              id,
              result: {
                content: [
                  {
                    type: "text",
                    text: `Error executing tool ${toolName}: ${errorMessage}`,
                  },
                ],
                isError: true,
              },
            },
            { headers: { "Access-Control-Allow-Origin": "*" } }
          );
        }
      }

      default: {
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            error: {
              code: -32601,
              message: `Method not found: ${method}`,
            },
          },
          { status: 404, headers: { "Access-Control-Allow-Origin": "*" } }
        );
      }
    }
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Malformed JSON-RPC request";
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: errorMessage },
      },
      { status: 400, headers: { "Access-Control-Allow-Origin": "*" } }
    );
  }
}

// SSE Support for clients that stream events
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const auth = await verifyMcpBearerToken(authHeader);

  if (!auth.valid) {
    return NextResponse.json(
      { error: "unauthorized", message: auth.error },
      {
        status: 401,
        headers: {
          "WWW-Authenticate": 'Bearer error="invalid_token"',
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  }

  // Return server status and info
  return NextResponse.json(
    {
      status: "online",
      name: "daily-personal-tracker-mcp",
      version: "1.0.0",
      toolsCount: MCP_TOOLS.length,
      tools: MCP_TOOLS.map((t) => t.name),
    },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
