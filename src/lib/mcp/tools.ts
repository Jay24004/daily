export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
  };
}

export const MCP_TOOLS: McpToolDefinition[] = [
  {
    name: "list_projects",
    description: "List all personal projects with their color, stages, and task summary counts.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "get_project",
    description: "Get comprehensive details of a specific project, its stages, and all its tasks.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string", description: "The UUID of the project" },
      },
      required: ["projectId"],
    },
  },
  {
    name: "create_project",
    description: "Create a new project with default stages (Backlog, To Do, In Progress, Review, Done).",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Project name" },
        description: { type: "string", description: "Project description" },
        color: {
          type: "string",
          description: "Accent color (amber, emerald, sky, violet, rose)",
          enum: ["amber", "emerald", "sky", "violet", "rose"],
        },
      },
      required: ["name"],
    },
  },
  {
    name: "get_todays_work",
    description:
      "Get all tasks for today across ALL projects: tasks active today (start_date <= today <= end_date), pinned for today, and overdue incomplete tasks.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "list_tasks",
    description: "Search and filter tasks across projects by project ID, priority, or pinned status.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string", description: "Filter by project ID" },
        priority: {
          type: "string",
          description: "Filter by priority",
          enum: ["low", "medium", "high", "urgent"],
        },
        isPinnedToday: { type: "boolean", description: "Filter pinned to today" },
      },
    },
  },
  {
    name: "create_task",
    description: "Create a new task in a project. Automatically records an activity log entry.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string", description: "Project UUID" },
        stageId: { type: "string", description: "Stage UUID (if omitted, uses first stage)" },
        title: { type: "string", description: "Task title" },
        description: { type: "string", description: "Task description or notes" },
        priority: {
          type: "string",
          enum: ["low", "medium", "high", "urgent"],
          default: "medium",
        },
        startDate: { type: "string", description: "ISO 8601 start date (e.g. 2026-11-17T09:00:00Z)" },
        endDate: { type: "string", description: "ISO 8601 end date (e.g. 2026-11-17T18:00:00Z)" },
        isPinnedToday: { type: "boolean", description: "Pin directly to Today's Work" },
        estimatedMinutes: { type: "integer", description: "Estimated duration in minutes" },
      },
      required: ["projectId", "title"],
    },
  },
  {
    name: "update_task",
    description:
      "Update a task's stage (move between columns), title, description, dates, or priority. Moving to a done stage automatically marks completion.",
    inputSchema: {
      type: "object",
      properties: {
        taskId: { type: "string", description: "Task UUID" },
        stageId: { type: "string", description: "New stage UUID to move the task" },
        title: { type: "string", description: "Updated title" },
        description: { type: "string", description: "Updated description" },
        priority: { type: "string", enum: ["low", "medium", "high", "urgent"] },
        startDate: { type: "string", description: "ISO 8601 start date" },
        endDate: { type: "string", description: "ISO 8601 end date" },
        isPinnedToday: { type: "boolean", description: "Pin or unpin from Today's Work" },
      },
      required: ["taskId"],
    },
  },
  {
    name: "manage_subtasks",
    description: "Add a new subtask / internal item to a task, or toggle the completion status of an existing subtask.",
    inputSchema: {
      type: "object",
      properties: {
        action: { type: "string", enum: ["add", "toggle", "delete"], description: "Action to perform" },
        taskId: { type: "string", description: "Task UUID (required for 'add')" },
        subtaskId: { type: "string", description: "Subtask UUID (required for 'toggle' or 'delete')" },
        title: { type: "string", description: "Title of new subtask (required for 'add')" },
      },
      required: ["action"],
    },
  },
  {
    name: "log_time",
    description: "Record time spent working on a task with optional notes.",
    inputSchema: {
      type: "object",
      properties: {
        taskId: { type: "string", description: "Task UUID" },
        durationMinutes: { type: "integer", description: "Duration in minutes" },
        notes: { type: "string", description: "Notes about what was accomplished" },
      },
      required: ["taskId", "durationMinutes"],
    },
  },
  {
    name: "get_activity_summary",
    description: "Get recent activity logs (creations, moves, completions) and total time tracked today.",
    inputSchema: {
      type: "object",
      properties: {
        limit: { type: "integer", description: "Max logs to return (default 20)" },
      },
    },
  },
];
