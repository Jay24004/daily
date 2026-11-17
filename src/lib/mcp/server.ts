import { db } from "../db/index";
import {
  projects,
  projectStages,
  tasks,
  subtasks,
  activityLogs,
  timeEntries,
} from "../db/schema";
import { eq, and, or, lte, gte, lt, isNull, desc } from "drizzle-orm";
import { MCP_TOOLS, McpToolDefinition } from "./tools";

export { MCP_TOOLS };
export type { McpToolDefinition };

export async function executeMcpTool(name: string, args: Record<string, any>): Promise<any> {
  const now = new Date();

  switch (name) {
    case "list_projects": {
      const allProjects = await db.select().from(projects).orderBy(desc(projects.createdAt));
      const allStages = await db.select().from(projectStages).orderBy(projectStages.order);
      const allTasks = await db.select().from(tasks);

      const result = allProjects.map((p) => {
        const pStages = allStages.filter((s) => s.projectId === p.id);
        const pTasks = allTasks.filter((t) => t.projectId === p.id);
        return {
          id: p.id,
          name: p.name,
          description: p.description,
          color: p.color,
          stages: pStages.map((s) => ({ id: s.id, name: s.name, colorAccent: s.colorAccent, isDone: s.isDoneStage })),
          taskCount: pTasks.length,
          completedCount: pTasks.filter((t) => t.completedAt !== null).length,
        };
      });

      return { projects: result };
    }

    case "get_project": {
      const { projectId } = args;
      const proj = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
      if (!proj[0]) throw new Error(`Project with ID ${projectId} not found`);

      const stages = await db
        .select()
        .from(projectStages)
        .where(eq(projectStages.projectId, projectId))
        .orderBy(projectStages.order);

      const projectTasks = await db
        .select()
        .from(tasks)
        .where(eq(tasks.projectId, projectId))
        .orderBy(tasks.order);

      const taskIds = projectTasks.map((t) => t.id);
      let projectSubtasks: any[] = [];
      if (taskIds.length > 0) {
        projectSubtasks = await db.select().from(subtasks);
      }

      const tasksWithSubtasks = projectTasks.map((t) => ({
        ...t,
        subtasks: projectSubtasks.filter((s) => s.taskId === t.id),
      }));

      return {
        project: proj[0],
        stages,
        tasks: tasksWithSubtasks,
      };
    }

    case "create_project": {
      const { name, description, color = "sky" } = args;
      const [newProj] = await db
        .insert(projects)
        .values({
          name,
          description: description || null,
          color,
        })
        .returning();

      // Create standard default stages
      const defaultStages = [
        { name: "Backlog", order: 0, colorAccent: "sky", isDoneStage: false },
        { name: "To Do", order: 1, colorAccent: "slate", isDoneStage: false },
        { name: "In Progress", order: 2, colorAccent: "amber", isDoneStage: false },
        { name: "Review", order: 3, colorAccent: "violet", isDoneStage: false },
        { name: "Done", order: 4, colorAccent: "emerald", isDoneStage: true },
      ];

      const createdStages = await db
        .insert(projectStages)
        .values(
          defaultStages.map((s) => ({
            projectId: newProj.id,
            name: s.name,
            order: s.order,
            colorAccent: s.colorAccent,
            isDoneStage: s.isDoneStage,
          }))
        )
        .returning();

      await db.insert(activityLogs).values({
        projectId: newProj.id,
        action: "create_project",
        details: { name: newProj.name },
      });

      return {
        project: newProj,
        stages: createdStages,
      };
    }

    case "get_todays_work": {
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
      const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

      // Criteria:
      // 1. start_date <= todayEnd AND end_date >= todayStart
      // 2. is_pinned_today = true
      // 3. end_date < todayStart AND completed_at IS NULL (Overdue)
      const allTasks = await db.select().from(tasks);
      const allProjects = await db.select().from(projects);
      const allStages = await db.select().from(projectStages);
      const allSubtasks = await db.select().from(subtasks);

      const projectMap = new Map(allProjects.map((p) => [p.id, p]));
      const stageMap = new Map(allStages.map((s) => [s.id, s]));

      const todaysTasks = allTasks.filter((t) => {
        if (t.isPinnedToday) return true;

        const start = t.startDate ? new Date(t.startDate) : null;
        const end = t.endDate ? new Date(t.endDate) : null;

        // Active today
        if (start && end && start <= todayEnd && end >= todayStart) return true;
        if (start && !end && start <= todayEnd && start >= todayStart) return true;
        if (!start && end && end <= todayEnd && end >= todayStart) return true;

        // Overdue incomplete
        if (end && end < todayStart && !t.completedAt) return true;

        return false;
      });

      const formatted = todaysTasks.map((t) => {
        const p = projectMap.get(t.projectId);
        const s = stageMap.get(t.stageId);
        const taskSubs = allSubtasks.filter((sub) => sub.taskId === t.id);

        const end = t.endDate ? new Date(t.endDate) : null;
        const isOverdue = end ? end < todayStart && !t.completedAt : false;
        const isCompleted = !!t.completedAt;

        let statusCategory = "scheduled";
        if (isCompleted) {
          statusCategory = "completed";
        } else if (isOverdue) {
          statusCategory = "overdue";
        } else if (s?.name.toLowerCase().includes("progress") || t.isPinnedToday) {
          statusCategory = "active_focus";
        }

        return {
          id: t.id,
          title: t.title,
          description: t.description,
          priority: t.priority,
          startDate: t.startDate,
          endDate: t.endDate,
          isPinnedToday: t.isPinnedToday,
          completedAt: t.completedAt,
          statusCategory,
          project: { id: p?.id, name: p?.name, color: p?.color },
          stage: { id: s?.id, name: s?.name, colorAccent: s?.colorAccent, isDone: s?.isDoneStage },
          subtasks: taskSubs,
        };
      });

      return {
        date: todayStart.toISOString().split("T")[0],
        totalCount: formatted.length,
        activeFocusCount: formatted.filter((t) => t.statusCategory === "active_focus").length,
        overdueCount: formatted.filter((t) => t.statusCategory === "overdue").length,
        completedCount: formatted.filter((t) => t.statusCategory === "completed").length,
        tasks: formatted,
      };
    }

    case "list_tasks": {
      const { projectId, priority, isPinnedToday } = args;
      let query = db.select().from(tasks);
      const conditions: any[] = [];

      if (projectId) conditions.push(eq(tasks.projectId, projectId));
      if (priority) conditions.push(eq(tasks.priority, priority));
      if (typeof isPinnedToday === "boolean") conditions.push(eq(tasks.isPinnedToday, isPinnedToday));

      const rows = conditions.length > 0 ? await query.where(and(...conditions)) : await query;
      return { tasks: rows };
    }

    case "create_task": {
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
      } = args;

      let targetStageId = stageId;
      if (!targetStageId) {
        const stages = await db
          .select()
          .from(projectStages)
          .where(eq(projectStages.projectId, projectId))
          .orderBy(projectStages.order)
          .limit(1);
        if (!stages[0]) throw new Error("No stage found for project");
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

      return { task: newTask };
    }

    case "update_task": {
      const { taskId, stageId, title, description, priority, startDate, endDate, isPinnedToday } = args;

      const [existingTask] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
      if (!existingTask) throw new Error(`Task with ID ${taskId} not found`);

      const updateData: any = { updatedAt: new Date() };
      if (title !== undefined) updateData.title = title;
      if (description !== undefined) updateData.description = description;
      if (priority !== undefined) updateData.priority = priority;
      if (startDate !== undefined) updateData.startDate = startDate ? new Date(startDate) : null;
      if (endDate !== undefined) updateData.endDate = endDate ? new Date(endDate) : null;
      if (isPinnedToday !== undefined) updateData.isPinnedToday = isPinnedToday;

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
          updateData.completedAt = null; // Reopened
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

      const [updatedTask] = await db.update(tasks).set(updateData).where(eq(tasks.id, taskId)).returning();
      return { task: updatedTask };
    }

    case "manage_subtasks": {
      const { action, taskId, subtaskId, title } = args;

      if (action === "add") {
        if (!taskId || !title) throw new Error("taskId and title are required to add a subtask");
        const [newSub] = await db
          .insert(subtasks)
          .values({
            taskId,
            title,
          })
          .returning();
        return { subtask: newSub };
      }

      if (action === "toggle") {
        if (!subtaskId) throw new Error("subtaskId is required to toggle");
        const [existing] = await db.select().from(subtasks).where(eq(subtasks.id, subtaskId)).limit(1);
        if (!existing) throw new Error("Subtask not found");

        const isCompleted = !existing.isCompleted;
        const [updated] = await db
          .update(subtasks)
          .set({
            isCompleted,
            completedAt: isCompleted ? new Date() : null,
          })
          .where(eq(subtasks.id, subtaskId))
          .returning();

        return { subtask: updated };
      }

      if (action === "delete") {
        if (!subtaskId) throw new Error("subtaskId is required to delete");
        await db.delete(subtasks).where(eq(subtasks.id, subtaskId));
        return { success: true };
      }

      throw new Error(`Unknown action: ${action}`);
    }

    case "log_time": {
      const { taskId, durationMinutes, notes } = args;
      const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
      if (!task) throw new Error(`Task with ID ${taskId} not found`);

      const durationSeconds = durationMinutes * 60;
      const endTime = new Date();
      const startTime = new Date(endTime.getTime() - durationSeconds * 1000);

      const [entry] = await db
        .insert(timeEntries)
        .values({
          projectId: task.projectId,
          taskId: task.id,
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
        details: { durationMinutes, taskTitle: task.title, notes },
      });

      return { timeEntry: entry };
    }

    case "get_activity_summary": {
      const limit = args.limit || 20;
      const logs = await db
        .select()
        .from(activityLogs)
        .orderBy(desc(activityLogs.createdAt))
        .limit(limit);

      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
      const todaysEntries = await db
        .select()
        .from(timeEntries)
        .where(gte(timeEntries.startTime, todayStart));

      const totalSecondsToday = todaysEntries.reduce((sum, e) => sum + (e.durationSeconds || 0), 0);

      return {
        totalTrackedMinutesToday: Math.round(totalSecondsToday / 60),
        recentActivities: logs,
      };
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}
