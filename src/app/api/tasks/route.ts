import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { tasks, projectStages, activityLogs } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");
    const stageId = searchParams.get("stageId");
    const priority = searchParams.get("priority");

    const conditions: any[] = [];
    if (projectId) conditions.push(eq(tasks.projectId, projectId));
    if (stageId) conditions.push(eq(tasks.stageId, stageId));
    if (priority) conditions.push(eq(tasks.priority, priority));

    const rows = conditions.length > 0
      ? await db.select().from(tasks).where(and(...conditions)).orderBy(tasks.order)
      : await db.select().from(tasks).orderBy(tasks.order);

    return NextResponse.json({ tasks: rows });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to load tasks";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      projectId,
      stageId,
      title,
      description,
      priority = "medium",
      startDate,
      endDate,
      isPinnedToday = false,
      estimatedMinutes,
    } = body;

    if (!projectId || !title) {
      return NextResponse.json({ error: "projectId and title are required" }, { status: 400 });
    }

    let targetStageId = stageId;
    if (!targetStageId) {
      const stages = await db
        .select()
        .from(projectStages)
        .where(eq(projectStages.projectId, projectId))
        .orderBy(projectStages.order)
        .limit(1);
      if (!stages[0]) {
        return NextResponse.json({ error: "No stages found for project" }, { status: 400 });
      }
      targetStageId = stages[0].id;
    }

    const [newTask] = await db
      .insert(tasks)
      .values({
        projectId,
        stageId: targetStageId,
        title,
        description: description || null,
        priority,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        isPinnedToday,
        estimatedMinutes: estimatedMinutes || null,
      })
      .returning();

    await db.insert(activityLogs).values({
      projectId,
      taskId: newTask.id,
      action: "create_task",
      details: { title: newTask.title, priority: newTask.priority },
    });

    return NextResponse.json({ task: { ...newTask, subtasks: [] } }, { status: 201 });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to create task";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
