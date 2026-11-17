import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { tasks, projectStages, subtasks, activityLogs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const [task] = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1);

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const taskSubtasks = await db
      .select()
      .from(subtasks)
      .where(eq(subtasks.taskId, id))
      .orderBy(subtasks.order);

    return NextResponse.json({ task: { ...task, subtasks: taskSubtasks } });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to load task";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body = await req.json();
    const {
      title,
      description,
      stageId,
      priority,
      startDate,
      endDate,
      isPinnedToday,
      estimatedMinutes,
      order,
    } = body;

    const [existingTask] = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1);
    if (!existingTask) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const updateData: any = { updatedAt: new Date() };
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (priority !== undefined) updateData.priority = priority;
    if (startDate !== undefined) updateData.startDate = startDate ? new Date(startDate) : null;
    if (endDate !== undefined) updateData.endDate = endDate ? new Date(endDate) : null;
    if (isPinnedToday !== undefined) updateData.isPinnedToday = isPinnedToday;
    if (estimatedMinutes !== undefined) updateData.estimatedMinutes = estimatedMinutes;
    if (order !== undefined) updateData.order = order;

    if (stageId && stageId !== existingTask.stageId) {
      updateData.stageId = stageId;
      const [newStage] = await db
        .select()
        .from(projectStages)
        .where(eq(projectStages.id, stageId))
        .limit(1);

      if (newStage?.isDoneStage) {
        updateData.completedAt = new Date();
      } else if (existingTask.completedAt) {
        updateData.completedAt = null;
      }

      await db.insert(activityLogs).values({
        projectId: existingTask.projectId,
        taskId: existingTask.id,
        action: newStage?.isDoneStage ? "complete_task" : "move_stage",
        details: {
          taskTitle: existingTask.title,
          newStageName: newStage?.name,
        },
      });
    }

    const [updatedTask] = await db.update(tasks).set(updateData).where(eq(tasks.id, id)).returning();

    const taskSubtasks = await db
      .select()
      .from(subtasks)
      .where(eq(subtasks.taskId, id))
      .orderBy(subtasks.order);

    return NextResponse.json({ task: { ...updatedTask, subtasks: taskSubtasks } });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to update task";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    await db.delete(tasks).where(eq(tasks.id, id));
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to delete task";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
