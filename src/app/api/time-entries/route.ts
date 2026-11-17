import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { timeEntries, tasks, projects, activityLogs } from "@/lib/db/schema";
import { eq, desc, isNull } from "drizzle-orm";

export async function GET() {
  try {
    const entries = await db
      .select({
        id: timeEntries.id,
        taskId: timeEntries.taskId,
        projectId: timeEntries.projectId,
        startTime: timeEntries.startTime,
        endTime: timeEntries.endTime,
        durationSeconds: timeEntries.durationSeconds,
        notes: timeEntries.notes,
        createdAt: timeEntries.createdAt,
      })
      .from(timeEntries)
      .orderBy(desc(timeEntries.startTime))
      .limit(50);

    const allTasks = await db.select().from(tasks);
    const allProjects = await db.select().from(projects);

    const taskMap = new Map(allTasks.map((t) => [t.id, t]));
    const projectMap = new Map(allProjects.map((p) => [p.id, p]));

    const activeTimerRow = entries.find((e) => e.endTime === null);

    const formattedEntries = entries.map((e) => {
      const task = e.taskId ? taskMap.get(e.taskId) : null;
      const project = e.projectId ? projectMap.get(e.projectId) : null;
      return {
        ...e,
        taskTitle: task?.title || "General",
        projectName: project?.name || "General",
        projectColor: project?.color || "sky",
      };
    });

    let activeTimer = null;
    if (activeTimerRow) {
      const task = activeTimerRow.taskId ? taskMap.get(activeTimerRow.taskId) : null;
      const project = activeTimerRow.projectId ? projectMap.get(activeTimerRow.projectId) : null;
      activeTimer = {
        ...activeTimerRow,
        taskTitle: task?.title || "Active Task",
        projectName: project?.name || "Project",
        projectColor: project?.color || "emerald",
      };
    }

    return NextResponse.json({
      entries: formattedEntries,
      activeTimer,
    });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to load time entries";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, taskId, durationMinutes, notes } = body;

    const now = new Date();

    if (action === "start") {
      if (!taskId) {
        return NextResponse.json({ error: "taskId is required to start a timer" }, { status: 400 });
      }

      // Stop any existing running timer first
      const [existingActive] = await db
        .select()
        .from(timeEntries)
        .where(isNull(timeEntries.endTime))
        .limit(1);

      if (existingActive) {
        const start = new Date(existingActive.startTime);
        const durationSec = Math.max(0, Math.floor((now.getTime() - start.getTime()) / 1000));
        await db
          .update(timeEntries)
          .set({
            endTime: now,
            durationSeconds: durationSec,
          })
          .where(eq(timeEntries.id, existingActive.id));
      }

      const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
      if (!task) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 });
      }

      const [newTimer] = await db
        .insert(timeEntries)
        .values({
          taskId,
          projectId: task.projectId,
          startTime: now,
          endTime: null,
          durationSeconds: 0,
          notes: notes || null,
        })
        .returning();

      return NextResponse.json({ activeTimer: newTimer });
    }

    if (action === "stop") {
      const [existingActive] = await db
        .select()
        .from(timeEntries)
        .where(isNull(timeEntries.endTime))
        .limit(1);

      if (!existingActive) {
        return NextResponse.json({ error: "No active timer running" }, { status: 400 });
      }

      const start = new Date(existingActive.startTime);
      const durationSec = Math.max(0, Math.floor((now.getTime() - start.getTime()) / 1000));

      const [stopped] = await db
        .update(timeEntries)
        .set({
          endTime: now,
          durationSeconds: durationSec,
          notes: notes || existingActive.notes,
        })
        .where(eq(timeEntries.id, existingActive.id))
        .returning();

      if (existingActive.taskId) {
        const [task] = await db.select().from(tasks).where(eq(tasks.id, existingActive.taskId)).limit(1);
        if (task) {
          await db.insert(activityLogs).values({
            projectId: task.projectId,
            taskId: task.id,
            action: "log_time",
            details: {
              taskTitle: task.title,
              durationMinutes: Math.round(durationSec / 60),
            },
          });
        }
      }

      return NextResponse.json({ stoppedTimer: stopped });
    }

    if (action === "manual") {
      if (!taskId || typeof durationMinutes !== "number") {
        return NextResponse.json({ error: "taskId and durationMinutes are required" }, { status: 400 });
      }

      const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
      if (!task) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 });
      }

      const durationSeconds = durationMinutes * 60;
      const endTime = now;
      const startTime = new Date(now.getTime() - durationSeconds * 1000);

      const [entry] = await db
        .insert(timeEntries)
        .values({
          taskId,
          projectId: task.projectId,
          startTime,
          endTime,
          durationSeconds,
          notes: notes || null,
        })
        .returning();

      await db.insert(activityLogs).values({
        projectId: task.projectId,
        taskId: task.id,
        action: "log_time",
        details: { taskTitle: task.title, durationMinutes, notes },
      });

      return NextResponse.json({ entry }, { status: 201 });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to record time";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Time entry ID is required" }, { status: 400 });
    }

    await db.delete(timeEntries).where(eq(timeEntries.id, id));
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to delete time entry";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
