import { NextRequest, NextResponse } from "next/server";
import { registerOAuthClient } from "@/lib/auth/oidc";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body.redirect_uris || !Array.isArray(body.redirect_uris)) {
      return NextResponse.json(
        { error: "invalid_client_metadata", error_description: "redirect_uris array is required" },
        { status: 400 }
      );
    }

    const client = await registerOAuthClient({
      client_name: body.client_name,
      redirect_uris: body.redirect_uris,
      grant_types: body.grant_types,
      response_types: body.response_types,
      scope: body.scope,
    });

    return NextResponse.json(client, {
      status: 201,
      headers: {
        "Cache-Control": "no-store",
        "Pragma": "no-cache",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Registration failed";
    return NextResponse.json(
      { error: "server_error", error_description: errorMessage },
      { status: 500 }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
