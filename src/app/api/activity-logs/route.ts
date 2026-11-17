import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { activityLogs, tasks, projects, timeEntries } from "@/lib/db/schema";
import { desc, gte } from "drizzle-orm";

export async function GET() {
  try {
    const logs = await db
      .select({
        id: activityLogs.id,
        projectId: activityLogs.projectId,
        taskId: activityLogs.taskId,
        action: activityLogs.action,
        details: activityLogs.details,
        createdAt: activityLogs.createdAt,
      })
      .from(activityLogs)
      .orderBy(desc(activityLogs.createdAt))
      .limit(50);

    const allProjects = await db.select().from(projects);
    const allTasks = await db.select().from(tasks);

    const projectMap = new Map(allProjects.map((p) => [p.id, p]));
    const taskMap = new Map(allTasks.map((t) => [t.id, t]));

    const enrichedLogs = logs.map((l) => {
      const p = l.projectId ? projectMap.get(l.projectId) : null;
      const t = l.taskId ? taskMap.get(l.taskId) : null;
      return {
        ...l,
        projectName: p?.name || "Project",
        projectColor: p?.color || "sky",
        taskTitle: t?.title || (l.details as any)?.taskTitle || "Task",
      };
    });

    // Compute 60-day heatmap data
    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);
    sixtyDaysAgo.setHours(0, 0, 0, 0);

    const recentLogs = await db
      .select()
      .from(activityLogs)
      .where(gte(activityLogs.createdAt, sixtyDaysAgo));

    const recentTime = await db
      .select()
      .from(timeEntries)
      .where(gte(timeEntries.startTime, sixtyDaysAgo));

    const dayMap = new Map<string, { count: number; minutes: number }>();

    for (let d = new Date(sixtyDaysAgo); d <= new Date(); d.setDate(d.getDate() + 1)) {
      const key = d.toISOString().split("T")[0];
      dayMap.set(key, { count: 0, minutes: 0 });
    }

    recentLogs.forEach((l) => {
      const key = new Date(l.createdAt).toISOString().split("T")[0];
      if (dayMap.has(key)) {
        const item = dayMap.get(key)!;
        item.count += 1;
      }
    });

    recentTime.forEach((t) => {
      const key = new Date(t.startTime).toISOString().split("T")[0];
      if (dayMap.has(key)) {
        const item = dayMap.get(key)!;
        item.minutes += Math.round((t.durationSeconds || 0) / 60);
      }
    });

    const heatmap = Array.from(dayMap.entries()).map(([date, data]) => ({
      date,
      count: data.count,
      minutes: data.minutes,
      level: Math.min(4, Math.floor((data.count + (data.minutes > 0 ? 1 : 0)) / 2)),
    }));

    return NextResponse.json({
      logs: enrichedLogs,
      heatmap,
    });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to load activity logs";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
