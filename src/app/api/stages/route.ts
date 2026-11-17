import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { projectStages } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { projectId, name, colorAccent = "slate", isDoneStage = false, order = 0 } = body;

    if (!projectId || !name) {
      return NextResponse.json({ error: "projectId and name are required" }, { status: 400 });
    }

    const [newStage] = await db
      .insert(projectStages)
      .values({
        projectId,
        name,
        colorAccent,
        isDoneStage,
        order,
      })
      .returning();

    return NextResponse.json({ stage: newStage }, { status: 201 });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to create stage";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, name, colorAccent, isDoneStage, order } = body;

    if (!id) {
      return NextResponse.json({ error: "Stage ID is required" }, { status: 400 });
    }

    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (colorAccent !== undefined) updateData.colorAccent = colorAccent;
    if (isDoneStage !== undefined) updateData.isDoneStage = isDoneStage;
    if (order !== undefined) updateData.order = order;

    const [updated] = await db
      .update(projectStages)
      .set(updateData)
      .where(eq(projectStages.id, id))
      .returning();

    return NextResponse.json({ stage: updated });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to update stage";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Stage ID is required" }, { status: 400 });
    }

    await db.delete(projectStages).where(eq(projectStages.id, id));
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to delete stage";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
