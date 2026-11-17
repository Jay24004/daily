import { NextRequest, NextResponse } from "next/server";
import { getOAuthClient, createAuthorizationCode } from "@/lib/auth/oidc";
import { getSession } from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const clientId = searchParams.get("client_id");
  const redirectUri = searchParams.get("redirect_uri");
  const responseType = searchParams.get("response_type");
  const state = searchParams.get("state");
  const codeChallenge = searchParams.get("code_challenge");
  const codeChallengeMethod = searchParams.get("code_challenge_method") || "S256";
  const scope = searchParams.get("scope") || "mcp:all";

  if (!clientId || !redirectUri || responseType !== "code") {
    return NextResponse.json(
      { error: "invalid_request", error_description: "Missing or invalid client_id, redirect_uri, or response_type" },
      { status: 400 }
    );
  }

  const client = await getOAuthClient(clientId);
  if (!client) {
    return NextResponse.json(
      { error: "unauthorized_client", error_description: "Client ID not recognized" },
      { status: 400 }
    );
  }

  // Check if Web UI user is logged in
  const session = await getSession();

  // If not logged in, redirect to login page with return_url
  if (!session) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("return_url", req.nextUrl.toString());
    return NextResponse.redirect(loginUrl);
  }

  // User is authenticated. Generate authorization code
  const code = await createAuthorizationCode({
    clientId,
    redirectUri,
    codeChallenge: codeChallenge || undefined,
    codeChallengeMethod: codeChallengeMethod || undefined,
    scope,
  });

  const target = new URL(redirectUri);
  target.searchParams.set("code", code);
  if (state) {
    target.searchParams.set("state", state);
  }

  return NextResponse.redirect(target.toString());
}
