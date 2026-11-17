import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { mcpOAuthClients, mcpOAuthTokens } from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const clients = await db
    .select({
      clientId: mcpOAuthClients.clientId,
      clientName: mcpOAuthClients.clientName,
      redirectUris: mcpOAuthClients.redirectUris,
      scope: mcpOAuthClients.scope,
      createdAt: mcpOAuthClients.createdAt,
    })
    .from(mcpOAuthClients)
    .orderBy(desc(mcpOAuthClients.createdAt));

  return NextResponse.json({ clients });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const clientId = searchParams.get("clientId");

  if (!clientId) {
    return NextResponse.json({ error: "Missing clientId" }, { status: 400 });
  }

  // Delete tokens and client
  await db.delete(mcpOAuthTokens).where(eq(mcpOAuthTokens.clientId, clientId));
  await db.delete(mcpOAuthClients).where(eq(mcpOAuthClients.clientId, clientId));

  return NextResponse.json({ success: true });
}
