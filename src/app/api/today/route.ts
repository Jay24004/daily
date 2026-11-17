import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { tasks, projects, projectStages, subtasks, timeEntries } from "@/lib/db/schema";
import { desc, gte } from "drizzle-orm";

export async function GET() {
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    const allTasks = await db.select().from(tasks).orderBy(desc(tasks.priority), tasks.order);
    const allProjects = await db.select().from(projects);
    const allStages = await db.select().from(projectStages);
    const allSubtasks = await db.select().from(subtasks);
    const todaysTimeEntries = await db
      .select()
      .from(timeEntries)
      .where(gte(timeEntries.startTime, todayStart));

    const projectMap = new Map(allProjects.map((p) => [p.id, p]));
    const stageMap = new Map(allStages.map((s) => [s.id, s]));

    // Match today's work
    const matchedTasks = allTasks.filter((t) => {
      // 1. Pinned for today
      if (t.isPinnedToday) return true;

      const start = t.startDate ? new Date(t.startDate) : null;
      const end = t.endDate ? new Date(t.endDate) : null;
      const completed = t.completedAt ? new Date(t.completedAt) : null;

      // Completed today
      if (completed && completed >= todayStart && completed <= todayEnd) return true;

      // Active range: start <= todayEnd and end >= todayStart
      if (start && end && start <= todayEnd && end >= todayStart) return true;
      if (start && !end && start <= todayEnd && start >= todayStart) return true;
      if (!start && end && end <= todayEnd && end >= todayStart) return true;

      // Overdue incomplete
      if (end && end < todayStart && !completed) return true;

      return false;
    });

    const formatted = matchedTasks.map((t) => {
      const p = projectMap.get(t.projectId);
      const s = stageMap.get(t.stageId);
      const taskSubs = allSubtasks.filter((sub) => sub.taskId === t.id);
      const taskTimes = todaysTimeEntries.filter((te) => te.taskId === t.id);
      const totalSecondsToday = taskTimes.reduce((acc, te) => acc + (te.durationSeconds || 0), 0);

      const end = t.endDate ? new Date(t.endDate) : null;
      const completed = t.completedAt ? new Date(t.completedAt) : null;
      const isCompleted = !!completed;
      const isOverdue = end ? end < todayStart && !isCompleted : false;

      let statusCategory = "scheduled";
      if (isCompleted) {
        statusCategory = "completed";
      } else if (isOverdue) {
        statusCategory = "overdue";
      } else if (s?.name.toLowerCase().includes("progress") || t.isPinnedToday) {
        statusCategory = "active_focus";
      }

      return {
        ...t,
        project: p || { id: t.projectId, name: "Unknown", color: "sky" },
        stage: s || { id: t.stageId, name: "Unknown", colorAccent: "slate", isDoneStage: false },
        subtasks: taskSubs,
        totalSecondsToday,
        statusCategory,
        isOverdue,
      };
    });

    return NextResponse.json({
      date: todayStart.toISOString(),
      tasks: formatted,
      counts: {
        total: formatted.length,
        overdue: formatted.filter((t) => t.statusCategory === "overdue").length,
        activeFocus: formatted.filter((t) => t.statusCategory === "active_focus").length,
        scheduled: formatted.filter((t) => t.statusCategory === "scheduled").length,
        completed: formatted.filter((t) => t.statusCategory === "completed").length,
      },
    });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to load today's tasks";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
