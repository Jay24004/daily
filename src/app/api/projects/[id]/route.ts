import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { projects, projectStages, tasks, subtasks, activityLogs } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const stages = await db
      .select()
      .from(projectStages)
      .where(eq(projectStages.projectId, id))
      .orderBy(projectStages.order);

    const projectTasks = await db
      .select()
      .from(tasks)
      .where(eq(tasks.projectId, id))
      .orderBy(tasks.order);

    const taskIds = projectTasks.map((t) => t.id);
    let taskSubtasks: any[] = [];
    if (taskIds.length > 0) {
      taskSubtasks = await db.select().from(subtasks);
    }

    const tasksWithSubtasks = projectTasks.map((t) => ({
      ...t,
      subtasks: taskSubtasks.filter((s) => s.taskId === t.id),
    }));

    const logs = await db
      .select()
      .from(activityLogs)
      .where(eq(activityLogs.projectId, id))
      .orderBy(desc(activityLogs.createdAt))
      .limit(20);

    return NextResponse.json({
      project,
      stages,
      tasks: tasksWithSubtasks,
      activityLogs: logs,
    });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to load project";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { name, description, color, icon } = body;

    const updateData: any = { updatedAt: new Date() };
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (color !== undefined) updateData.color = color;
    if (icon !== undefined) updateData.icon = icon;

    const [updated] = await db
      .update(projects)
      .set(updateData)
      .where(eq(projects.id, id))
      .returning();

    return NextResponse.json({ project: updated });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to update project";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    await db.delete(projects).where(eq(projects.id, id));
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to delete project";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
