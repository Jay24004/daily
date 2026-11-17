import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { mcpOAuthCodes } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { verifyPkce, issueAccessToken, getOAuthClient } from "@/lib/auth/oidc";

export async function POST(req: NextRequest) {
  try {
    let grantType: string | null = null;
    let code: string | null = null;
    let redirectUri: string | null = null;
    let clientId: string | null = null;
    let clientSecret: string | null = null;
    let codeVerifier: string | null = null;

    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("application/x-www-form-urlencoded")) {
      const formData = await req.formData();
      grantType = formData.get("grant_type") as string;
      code = formData.get("code") as string;
      redirectUri = formData.get("redirect_uri") as string;
      clientId = formData.get("client_id") as string;
      clientSecret = formData.get("client_secret") as string;
      codeVerifier = formData.get("code_verifier") as string;
    } else {
      const body = await req.json();
      grantType = body.grant_type;
      code = body.code;
      redirectUri = body.redirect_uri;
      clientId = body.client_id;
      clientSecret = body.client_secret;
      codeVerifier = body.code_verifier;
    }

    // Also check Basic Auth header if present
    const authHeader = req.headers.get("authorization");
    if (authHeader && authHeader.startsWith("Basic ")) {
      const credentials = Buffer.from(authHeader.substring(6), "base64").toString("utf-8");
      const [u, p] = credentials.split(":");
      if (u) clientId = u;
      if (p) clientSecret = p;
    }

    if (grantType === "authorization_code") {
      if (!code) {
        return NextResponse.json(
          { error: "invalid_request", error_description: "Missing code" },
          { status: 400 }
        );
      }

      // Look up authorization code
      const [authCodeRow] = await db
        .select()
        .from(mcpOAuthCodes)
        .where(eq(mcpOAuthCodes.code, code))
        .limit(1);

      if (!authCodeRow) {
        return NextResponse.json(
          { error: "invalid_grant", error_description: "Invalid or expired authorization code" },
          { status: 400 }
        );
      }

      if (new Date() > new Date(authCodeRow.expiresAt)) {
        await db.delete(mcpOAuthCodes).where(eq(mcpOAuthCodes.code, code));
        return NextResponse.json(
          { error: "invalid_grant", error_description: "Authorization code expired" },
          { status: 400 }
        );
      }

      // Verify PKCE if challenge was set
      if (authCodeRow.codeChallenge) {
        if (!codeVerifier) {
          return NextResponse.json(
            { error: "invalid_grant", error_description: "code_verifier required for PKCE" },
            { status: 400 }
          );
        }

        const validPkce = verifyPkce(
          codeVerifier,
          authCodeRow.codeChallenge,
          authCodeRow.codeChallengeMethod || "S256"
        );

        if (!validPkce) {
          return NextResponse.json(
            { error: "invalid_grant", error_description: "PKCE verification failed" },
            { status: 400 }
          );
        }
      }

      // Code consumed: delete it
      await db.delete(mcpOAuthCodes).where(eq(mcpOAuthCodes.code, code));

      const tokenResult = await issueAccessToken({
        clientId: authCodeRow.clientId,
        scope: authCodeRow.scope || "mcp:all",
      });

      return NextResponse.json(tokenResult, {
        headers: {
          "Cache-Control": "no-store",
          "Pragma": "no-cache",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }

    if (grantType === "client_credentials") {
      if (!clientId) {
        return NextResponse.json(
          { error: "invalid_request", error_description: "Missing client_id" },
          { status: 400 }
        );
      }

      const client = await getOAuthClient(clientId);
      if (!client) {
        return NextResponse.json(
          { error: "invalid_client", error_description: "Client not found" },
          { status: 401 }
        );
      }

      const tokenResult = await issueAccessToken({
        clientId,
        scope: client.scope || "mcp:all",
      });

      return NextResponse.json(tokenResult, {
        headers: {
          "Cache-Control": "no-store",
          "Pragma": "no-cache",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }

    return NextResponse.json(
      { error: "unsupported_grant_type", error_description: `Grant type ${grantType} is not supported` },
      { status: 400 }
    );
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Token exchange error";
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
