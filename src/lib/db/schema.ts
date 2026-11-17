import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Projects Table
export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  color: text("color").notNull().default("sky"), // sky, amber, violet, emerald, rose
  icon: text("icon").default("folder"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// Stages Table per Project (Customizable Kanban Columns)
export const projectStages = pgTable("project_stages", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id")
    .references(() => projects.id, { onDelete: "cascade" })
    .notNull(),
  name: text("name").notNull(),
  order: integer("order").notNull().default(0),
  colorAccent: text("color_accent").notNull().default("slate"), // slate, sky, amber, violet, emerald, rose
  isDoneStage: boolean("is_done_stage").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Tasks Table
export const tasks = pgTable("tasks", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id")
    .references(() => projects.id, { onDelete: "cascade" })
    .notNull(),
  stageId: uuid("stage_id")
    .references(() => projectStages.id, { onDelete: "cascade" })
    .notNull(),
  title: text("title").notNull(),
  description: text("description"),
  priority: text("priority").notNull().default("medium"), // low, medium, high, urgent
  startDate: timestamp("start_date", { withTimezone: true }),
  endDate: timestamp("end_date", { withTimezone: true }),
  isPinnedToday: boolean("is_pinned_today").notNull().default(false),
  estimatedMinutes: integer("estimated_minutes"),
  order: integer("order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

// Subtasks Table (Internal checklist items for a task)
export const subtasks = pgTable("subtasks", {
  id: uuid("id").primaryKey().defaultRandom(),
  taskId: uuid("task_id")
    .references(() => tasks.id, { onDelete: "cascade" })
    .notNull(),
  title: text("title").notNull(),
  isCompleted: boolean("is_completed").notNull().default(false),
  order: integer("order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

// Activity Logs Table (Audit trail of moves, completions, creations)
export const activityLogs = pgTable("activity_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").references(() => projects.id, { onDelete: "cascade" }),
  taskId: uuid("task_id").references(() => tasks.id, { onDelete: "set null" }),
  action: text("action").notNull(), // 'create_task', 'move_stage', 'complete_task', 'reopen_task', 'toggle_subtask', 'log_time', 'create_project'
  details: jsonb("details"), // JSON metadata { taskTitle, fromStage, toStage, durationMinutes, etc. }
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Time Entries Table (Duration logs and live stopwatch sessions)
export const timeEntries = pgTable("time_entries", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").references(() => projects.id, { onDelete: "cascade" }),
  taskId: uuid("task_id").references(() => tasks.id, { onDelete: "cascade" }),
  startTime: timestamp("start_time", { withTimezone: true }).notNull(),
  endTime: timestamp("end_time", { withTimezone: true }), // null while timer is active
  durationSeconds: integer("duration_seconds").default(0),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// MCP OAuth Clients Table (RFC 7591 Dynamic Client Registration)
export const mcpOAuthClients = pgTable("mcp_oauth_clients", {
  clientId: text("client_id").primaryKey(),
  clientSecret: text("client_secret"),
  clientName: text("client_name").notNull(),
  redirectUris: jsonb("redirect_uris").notNull(), // Array of URI strings
  grantTypes: jsonb("grant_types").notNull(), // e.g. ["authorization_code", "refresh_token"]
  responseTypes: jsonb("response_types").notNull(), // e.g. ["code"]
  scope: text("scope").notNull().default("mcp:all"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// MCP OAuth Authorization Codes (PKCE)
export const mcpOAuthCodes = pgTable("mcp_oauth_codes", {
  code: text("code").primaryKey(),
  clientId: text("client_id").notNull(),
  redirectUri: text("redirect_uri").notNull(),
  codeChallenge: text("code_challenge"),
  codeChallengeMethod: text("code_challenge_method"), // 'S256' or 'plain'
  scope: text("scope").default("mcp:all"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// MCP OAuth Access Tokens
export const mcpOAuthTokens = pgTable("mcp_oauth_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: text("client_id").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  tokenType: text("token_type").notNull().default("Bearer"),
  scope: text("scope").notNull().default("mcp:all"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// App Settings (Key-Value)
export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// Drizzle Relations
export const projectsRelations = relations(projects, ({ many }) => ({
  stages: many(projectStages),
  tasks: many(tasks),
  activityLogs: many(activityLogs),
  timeEntries: many(timeEntries),
}));

export const projectStagesRelations = relations(projectStages, ({ one, many }) => ({
  project: one(projects, {
    fields: [projectStages.projectId],
    references: [projects.id],
  }),
  tasks: many(tasks),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  project: one(projects, {
    fields: [tasks.projectId],
    references: [projects.id],
  }),
  stage: one(projectStages, {
    fields: [tasks.stageId],
    references: [projectStages.id],
  }),
  subtasks: many(subtasks),
  activityLogs: many(activityLogs),
  timeEntries: many(timeEntries),
}));

export const subtasksRelations = relations(subtasks, ({ one }) => ({
  task: one(tasks, {
    fields: [subtasks.taskId],
    references: [tasks.id],
  }),
}));
