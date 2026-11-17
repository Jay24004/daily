import { SignJWT, jwtVerify } from "jose";
import { db } from "../db/index";
import { mcpOAuthClients, mcpOAuthCodes, mcpOAuthTokens } from "../db/schema";
import { eq } from "drizzle-orm";
import crypto from "crypto";

const SECRET_KEY = new TextEncoder().encode(
  process.env.JWT_SECRET || "default_jwt_secret_key_at_least_32_characters_long_12345"
);

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

// RFC 7591 Dynamic Client Registration
export async function registerOAuthClient(params: {
  client_name?: string;
  redirect_uris: string[];
  grant_types?: string[];
  response_types?: string[];
  scope?: string;
}) {
  const clientId = "mcp_client_" + crypto.randomBytes(12).toString("hex");
  const clientSecret = "sec_" + crypto.randomBytes(24).toString("hex");
  const clientName = params.client_name || "MCP Chatbot Client";
  const redirectUris = params.redirect_uris || [];
  const grantTypes = params.grant_types || ["authorization_code", "refresh_token"];
  const responseTypes = params.response_types || ["code"];
  const scope = params.scope || "mcp:all";

  await db.insert(mcpOAuthClients).values({
    clientId,
    clientSecret,
    clientName,
    redirectUris,
    grantTypes,
    responseTypes,
    scope,
  });

  return {
    client_id: clientId,
    client_secret: clientSecret,
    client_name: clientName,
    redirect_uris: redirectUris,
    grant_types: grantTypes,
    response_types: responseTypes,
    scope,
    client_id_issued_at: Math.floor(Date.now() / 1000),
    token_endpoint_auth_method: "client_secret_post",
  };
}

export async function getOAuthClient(clientId: string) {
  const rows = await db
    .select()
    .from(mcpOAuthClients)
    .where(eq(mcpOAuthClients.clientId, clientId))
    .limit(1);
  return rows[0] || null;
}

// Authorization Code Grant with PKCE
export async function createAuthorizationCode(params: {
  clientId: string;
  redirectUri: string;
  codeChallenge?: string;
  codeChallengeMethod?: string;
  scope?: string;
}) {
  const code = "auth_code_" + crypto.randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  await db.insert(mcpOAuthCodes).values({
    code,
    clientId: params.clientId,
    redirectUri: params.redirectUri,
    codeChallenge: params.codeChallenge || null,
    codeChallengeMethod: params.codeChallengeMethod || null,
    scope: params.scope || "mcp:all",
    expiresAt,
  });

  return code;
}

// PKCE Verification
export function verifyPkce(verifier: string, challenge: string, method: string): boolean {
  if (method === "plain") {
    return verifier === challenge;
  }
  // Default is S256 (SHA-256 base64url-encoded)
  const hash = crypto.createHash("sha256").update(verifier).digest("base64url");
  return hash === challenge;
}

// Issue Access Token
export async function issueAccessToken(params: {
  clientId: string;
  scope?: string;
}) {
  const appUrl = getAppUrl();
  const token = await new SignJWT({
    sub: "personal_user",
    client_id: params.clientId,
    scope: params.scope || "mcp:all",
    role: "owner",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(appUrl)
    .setAudience(appUrl + "/api/mcp")
    .setIssuedAt()
    .setExpirationTime("60d")
    .sign(SECRET_KEY);

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 60 * 24 * 3600 * 1000);

  await db.insert(mcpOAuthTokens).values({
    clientId: params.clientId,
    tokenHash,
    tokenType: "Bearer",
    scope: params.scope || "mcp:all",
    expiresAt,
  });

  return {
    access_token: token,
    token_type: "Bearer",
    expires_in: 60 * 24 * 3600,
    scope: params.scope || "mcp:all",
  };
}

// Verify Bearer Token for MCP Requests
export async function verifyMcpBearerToken(authHeader: string | null): Promise<{
  valid: boolean;
  clientId?: string;
  error?: string;
}> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return { valid: false, error: "Missing or invalid Authorization header" };
  }

  const token = authHeader.substring(7).trim();
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY, {
      issuer: getAppUrl(),
    });

    return {
      valid: true,
      clientId: payload.client_id as string,
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Invalid token";
    return { valid: false, error: errorMessage };
  }
}
