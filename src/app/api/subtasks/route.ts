import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { subtasks, tasks, activityLogs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { taskId, title, order = 0 } = body;

    if (!taskId || !title) {
      return NextResponse.json({ error: "taskId and title are required" }, { status: 400 });
    }

    const [newSub] = await db
      .insert(subtasks)
      .values({
        taskId,
        title,
        order,
      })
      .returning();

    return NextResponse.json({ subtask: newSub }, { status: 201 });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to create subtask";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, isCompleted, title, order } = body;

    if (!id) {
      return NextResponse.json({ error: "Subtask ID is required" }, { status: 400 });
    }

    const updateData: any = {};
    if (typeof isCompleted === "boolean") {
      updateData.isCompleted = isCompleted;
      updateData.completedAt = isCompleted ? new Date() : null;
    }
    if (title !== undefined) updateData.title = title;
    if (order !== undefined) updateData.order = order;

    const [updated] = await db
      .update(subtasks)
      .set(updateData)
      .where(eq(subtasks.id, id))
      .returning();

    // Log activity if completed
    if (typeof isCompleted === "boolean" && updated) {
      const [task] = await db.select().from(tasks).where(eq(tasks.id, updated.taskId)).limit(1);
      if (task) {
        await db.insert(activityLogs).values({
          projectId: task.projectId,
          taskId: task.id,
          action: "toggle_subtask",
          details: { subtaskTitle: updated.title, isCompleted },
        });
      }
    }

    return NextResponse.json({ subtask: updated });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to update subtask";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Subtask ID is required" }, { status: 400 });
    }

    await db.delete(subtasks).where(eq(subtasks.id, id));
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to delete subtask";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
