import { NextResponse } from "next/server";

export async function GET() {
  // We use HS256 with symmetric secret, but return JWKS container for OIDC discovery compliance
  return NextResponse.json(
    {
      keys: [],
    },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=86400",
      },
    }
  );
}
