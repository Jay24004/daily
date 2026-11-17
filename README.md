# Personal Activity & Project Todo Tracker

A fast, minimal, personal activity and project tracking application with cross-project daily focus, rich dark mode with semantic accents, full-featured Model Context Protocol (MCP) server support with Dynamic Client Registration (DCR) and OpenID Connect (OIDC), and dual Dev/Prod Docker configurations.

---

## Key Features

- 📊 **Overview Dashboard (`/overview`)**:
  - High-level KPIs: Active projects, total tasks, overall completion rate, and today's tracked focus hours.
  - Interactive 25/5 Pomodoro Sprint Widget embedded directly into the command view.
  - Quick snapshot of today's focus tasks and upcoming deadlines for the next 7 days across all projects.
- 🍅 **Pomodoro Focus Technique (25m Focus / 5m Rest / 15m Long Break)**:
  - Phase selection: 25-minute deep focus, 5-minute short break, 15-minute long recharge.
  - Cycle tracker (`Session # of 4`).
  - Linked task selector that automatically logs 25 minutes to your selected task upon completion!
  - Built-in audio chime notification (synthesized via Web Audio API, zero external audio dependencies).
  - Synchronized across the top active bar and accessible from both `/overview` and `/activity`.
- 📌 **Today's Work Tab (`/`)**: Aggregated across all projects:
  - Tasks active today (`start_date <= today <= end_date`)
  - Explicitly pinned tasks (`is_pinned_today = true`)
  - Overdue incomplete tasks with days-overdue indicators
  - Tasks completed today
  - In-place quick stage changer, checklist subtask expander, and live stopwatch timer.
- 📁 **Projects & Kanban Stages**:
  - Customizable Kanban columns per project (default: Backlog, To Do, In Progress, Review, Done).
  - Add, rename, reorder, and configure done stages.
  - Internal subtasks / checklist items per task.
  - Priority badges (Urgent 🚨, High ⚡, Normal, Low) and start/end dates.
- ⏱️ **Activity & Time Tracker**:
  - 60-day visual activity density heatmap (GitHub commit-like dark calendar).
  - Live active stopwatch banner with real-time ticking, task notes, and pause/stop.
  - Manual time entry modal for offline logging.
  - Chronological audit feed of all project movements, creations, and completions.
- 🤖 **MCP Server Support with DCR & OpenID Connect**:
  - Native Model Context Protocol HTTP/SSE endpoint at `/api/mcp`.
  - RFC 7591 Dynamic Client Registration at `/api/oauth/register`.
  - OIDC Discovery at `/.well-known/openid-configuration` and `/.well-known/oauth-authorization-server`.
  - Exposes 10 full-management conversational tools for AI assistants (ChatGPT, Gemini, Claude).
- 🎨 **Minimalist Dark Aesthetic**:
  - Deep Zinc (`zinc-950`) dark surfaces.
  - Semantic functional accents: Emerald (done/timer active), Amber (in progress/today focus), Rose (overdue/urgent), Violet (in review), Sky (backlog/info).
- 🐳 **Docker Ready (Dev & Prod)**:
  - **Dev**: Binds host ports `3000` (App) & `5432` (DB) with volume mounting for hot reload.
  - **Prod**: Zero host port bindings, uses existing `internal` network with static IPs `172.30.0.36` (App) and `172.30.0.37` (Postgres DB).

---

## Architecture & Docker Setup

### 1. Production Docker (Internal Network & Static IPs)

In production, no ports are exposed to the host machine. The containers communicate exclusively within the pre-existing Docker network called `internal`.

1. Ensure the `internal` network exists on your host (if not already created):
   ```bash
   docker network create --subnet=172.30.0.0/16 internal
   ```

2. Start the production stack:
   ```bash
   docker compose -f docker-compose.prod.yml up -d
   ```

- **App Container**: `172.30.0.36:3000`
- **PostgreSQL Database**: `172.30.0.37:5432`
- Database migrations run automatically on startup via `scripts/migrate.mjs`.

### 2. Development Docker (Host Port Bindings & Hot Reload)

To develop locally with live code reload:
```bash
docker compose -f docker-compose.dev.yml up
```
- App accessible on `http://localhost:3000`
- Database accessible on `localhost:5432`

---

## Web UI Authentication

Accessing the Web UI is protected by a personal password login screen at `/login`:
- Default password: `admin` (or configure via `APP_PASSWORD` in `.env`).
- Session cookies (`daily_session`) are signed and validated via `jose`.

---

## MCP Server & Connecting AI Chatbots (ChatGPT / Gemini)

### Discovery & Endpoints
- **MCP Server Endpoint**: `http://172.30.0.36:3000/api/mcp` (or `http://localhost:3000/api/mcp`)
- **OpenID Discovery**: `/.well-known/openid-configuration`
- **Dynamic Client Registration (DCR)**: `/api/oauth/register`
- **OAuth Authorization**: `/api/oauth/authorize`
- **Token Endpoint**: `/api/oauth/token`

### 10 Conversational MCP Tools Available:
1. `list_projects`: List all projects with colors, stages, and task summary counts.
2. `get_project`: Get details of a project, its custom stages, and tasks.
3. `create_project`: Create a new project with customizable stages.
4. `get_todays_work`: Fetch aggregated tasks for today across all projects (active, pinned, overdue, and completed).
5. `list_tasks`: Filter tasks by project, stage, priority, or pinned status.
6. `create_task`: Create a task with start/end dates, priority, stage, and description.
7. `update_task`: Update stage, dates, title, priority, or pinned status.
8. `manage_subtasks`: Add checklist subtasks or toggle completion.
9. `log_time`: Record time spent working on a task.
10. `get_activity_summary`: Return recent activity log events and daily tracked focus minutes.

### Connecting in ChatGPT (Custom GPT / Actions):
1. Create or edit a Custom GPT in ChatGPT.
2. Under **Actions**, set the Authentication to **OAuth**.
3. Point to your app URL. ChatGPT will query `/.well-known/openid-configuration` and register via Dynamic Client Registration (RFC 7591).
4. Specify the MCP schema or point to `/api/mcp`.

---

## Project Structure

```
├── docker-compose.prod.yml    # Prod compose (internal net, 172.30.0.36 & 37, 0 host ports)
├── docker-compose.dev.yml     # Dev compose (port 3000 & 5432, live hot-reload)
├── Dockerfile.prod            # Multi-stage standalone Next.js image
├── Dockerfile.dev             # Alpine dev container
├── package.json
├── tsconfig.json
├── tailwind.config.ts         # Dark theme & semantic accent palette
├── scripts/
│   ├── migrate.mjs            # Idempotent DB migrations for PostgreSQL
│   ├── seed.mjs               # Demo projects, tasks, stages, and activity data
│   └── test-mcp-and-auth.mjs  # Automated MCP & OAuth verification test suite
└── src/
    ├── app/
    │   ├── page.tsx           # 📌 Today's Work view
    │   ├── projects/          # 📁 Projects overview & Kanban boards
    │   ├── activity/          # ⏱️ Activity heatmap & time tracker
    │   ├── settings/mcp/      # 🤖 MCP & AI Chatbot Hub
    │   ├── login/             # 🔒 Personal password login
    │   ├── api/               # REST APIs (today, tasks, projects, stages, time)
    │   ├── api/mcp/           # MCP JSON-RPC & SSE endpoint
    │   ├── api/oauth/         # DCR (RFC 7591), OIDC authorize, token, userinfo, jwks
    │   └── .well-known/       # OIDC discovery
    ├── components/            # UI components (Kanban, Today's Work, Modals, Timer)
    └── lib/
        ├── db/                # Drizzle ORM schema & PG pool
        ├── auth/              # OIDC, PKCE, DCR, and Web UI sessions
        └── mcp/               # Tool definitions & conversational executor
```
