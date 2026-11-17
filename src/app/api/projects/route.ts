import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { projects, projectStages, tasks, activityLogs } from "@/lib/db/schema";
import { desc } from "drizzle-orm";

export async function GET() {
  try {
    const allProjects = await db.select().from(projects).orderBy(desc(projects.createdAt));
    const allStages = await db.select().from(projectStages).orderBy(projectStages.order);
    const allTasks = await db.select().from(tasks);

    const result = allProjects.map((p) => {
      const pStages = allStages.filter((s) => s.projectId === p.id);
      const pTasks = allTasks.filter((t) => t.projectId === p.id);
      return {
        ...p,
        stages: pStages,
        taskCount: pTasks.length,
        completedCount: pTasks.filter((t) => t.completedAt !== null).length,
      };
    });

    return NextResponse.json({ projects: result });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to load projects";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, description, color = "sky", icon = "folder" } = body;

    if (!name || typeof name !== "string") {
      return NextResponse.json({ error: "Project name is required" }, { status: 400 });
    }

    const [newProject] = await db
      .insert(projects)
      .values({
        name,
        description: description || null,
        color,
        icon,
      })
      .returning();

    // Default Kanban stages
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
          projectId: newProject.id,
          name: s.name,
          order: s.order,
          colorAccent: s.colorAccent,
          isDoneStage: s.isDoneStage,
        }))
      )
      .returning();

    await db.insert(activityLogs).values({
      projectId: newProject.id,
      action: "create_project",
      details: { name: newProject.name },
    });

    return NextResponse.json(
      {
        project: {
          ...newProject,
          stages: createdStages,
          taskCount: 0,
          completedCount: 0,
        },
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Failed to create project";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
