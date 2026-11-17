import { NextRequest, NextResponse } from "next/server";
import { verifyMcpBearerToken } from "@/lib/auth/oidc";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const authResult = await verifyMcpBearerToken(authHeader);

  if (!authResult.valid) {
    return NextResponse.json(
      { error: "invalid_token", error_description: authResult.error },
      { status: 401 }
    );
  }

  return NextResponse.json(
    {
      sub: "personal_user",
      name: "Personal User",
      client_id: authResult.clientId,
      email: "user@daily.local",
      email_verified: true,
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
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization",
    },
  });
}
