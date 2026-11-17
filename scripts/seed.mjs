import pg from "pg";
import { applyMigrations } from "./migrate.mjs";

const { Pool } = pg;

const connectionString =
  process.env.DATABASE_URL ||
  "postgresql://daily_user:daily_pass@localhost:5432/daily_db";

async function runSeed() {
  const isReset = process.argv.includes("--reset") || process.argv.includes("-r");
  const pool = new Pool({ connectionString });
  const client = await pool.connect();

  try {
    console.log("Database connection established. Ensuring database schema exists...");
    await applyMigrations(client);

    if (isReset) {
      console.log("Reset flag detected. Purging existing workspace data...");
      await client.query(`
        TRUNCATE TABLE time_entries, activity_logs, subtasks, tasks, project_stages, projects, mcp_oauth_clients, mcp_oauth_tokens, mcp_oauth_codes CASCADE;
      `);
      console.log("Tables truncated.");
    } else {
      const { rows: existingProjects } = await client.query("SELECT COUNT(*) FROM projects");
      if (parseInt(existingProjects[0].count, 10) > 0) {
        console.log("Database already contains projects. Pass '--reset' to re-seed with fresh mock data.");
        return;
      }
    }

    console.log("Seeding rich personal projects, tasks, time logs, and activity events...");

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 0, 0);
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 20, 0, 0);
    const yesterday = new Date(today.getTime() - 24 * 3600 * 1000);
    const twoDaysAgo = new Date(today.getTime() - 2 * 24 * 3600 * 1000);
    const threeDaysAgo = new Date(today.getTime() - 3 * 24 * 3600 * 1000);
    const fourDaysAgo = new Date(today.getTime() - 4 * 24 * 3600 * 1000);
    const fiveDaysAgo = new Date(today.getTime() - 5 * 24 * 3600 * 1000);
    const tomorrow = new Date(today.getTime() + 24 * 3600 * 1000);
    const nextWeek = new Date(today.getTime() + 7 * 24 * 3600 * 1000);

    // ==========================================
    // 1. PROJECT: Infrastructure & Home Lab
    // ==========================================
    const { rows: [p1] } = await client.query(`
      INSERT INTO projects (name, description, color, icon)
      VALUES ('Infrastructure & Home Lab', 'Home server, Proxmox virtualization, Docker stacks, and backups', 'sky', 'server')
      RETURNING id
    `);

    const { rows: p1Stages } = await client.query(`
      INSERT INTO project_stages (project_id, name, "order", color_accent, is_done_stage)
      VALUES 
        ('${p1.id}', 'Backlog', 0, 'slate', false),
        ('${p1.id}', 'To Do', 1, 'sky', false),
        ('${p1.id}', 'In Progress', 2, 'amber', false),
        ('${p1.id}', 'Review', 3, 'violet', false),
        ('${p1.id}', 'Done', 4, 'emerald', true)
      RETURNING id, name
    `);
    const s1 = Object.fromEntries(p1Stages.map((s) => [s.name, s.id]));

    // Task 1.1: Today pinned
    const { rows: [t1_1] } = await client.query(`
      INSERT INTO tasks (project_id, stage_id, title, description, priority, start_date, end_date, is_pinned_today, estimated_minutes)
      VALUES (
        '${p1.id}', '${s1["In Progress"]}',
        'Verify BorgBackup snapshot integrity and retention',
        'Audit deduplicated backup chunks on local NAS and verify cloud sync integrity',
        'high', '${today.toISOString()}', '${todayEnd.toISOString()}', true, 45
      ) RETURNING id
    `);
    await client.query(`
      INSERT INTO subtasks (task_id, title, is_completed, "order", completed_at)
      VALUES
        ('${t1_1.id}', 'Check local cache integrity', true, 0, '${today.toISOString()}'),
        ('${t1_1.id}', 'Prune archives older than 30 days', true, 1, '${today.toISOString()}'),
        ('${t1_1.id}', 'Run dry-run restore of config directories', false, 2, NULL)
    `);

    // Task 1.2: Overdue
    const { rows: [t1_2] } = await client.query(`
      INSERT INTO tasks (project_id, stage_id, title, description, priority, start_date, end_date, is_pinned_today, estimated_minutes)
      VALUES (
        '${p1.id}', '${s1["To Do"]}',
        'Migrate WireGuard mesh tunnel to high-availability VPS',
        'Configure peer keys and endpoint failover routing across external subnets',
        'urgent', '${twoDaysAgo.toISOString()}', '${yesterday.toISOString()}', false, 60
      ) RETURNING id
    `);
    await client.query(`
      INSERT INTO subtasks (task_id, title, is_completed, "order")
      VALUES
        ('${t1_2.id}', 'Export client configuration profiles', true, 0),
        ('${t1_2.id}', 'Update firewall routing tables and allowed IPs', false, 1)
    `);

    // Task 1.3: Scheduled / Next week
    await client.query(`
      INSERT INTO tasks (project_id, stage_id, title, description, priority, start_date, end_date, is_pinned_today, estimated_minutes)
      VALUES (
        '${p1.id}', '${s1["To Do"]}',
        'Update Proxmox VE kernel and reboot cluster node 01',
        'Install security patches and test container live migration',
        'medium', '${tomorrow.toISOString()}', '${nextWeek.toISOString()}', false, 30
      )
    `);

    // Task 1.4: Done
    const { rows: [t1_4] } = await client.query(`
      INSERT INTO tasks (project_id, stage_id, title, description, priority, start_date, end_date, is_pinned_today, completed_at)
      VALUES (
        '${p1.id}', '${s1["Done"]}',
        'Deploy Nextcloud 28 container with Redis memory caching',
        'Docker compose stack with Redis transactional file locking and HTTPS reverse proxy',
        'high', '${fiveDaysAgo.toISOString()}', '${threeDaysAgo.toISOString()}', false, '${threeDaysAgo.toISOString()}'
      ) RETURNING id
    `);
    await client.query(`
      INSERT INTO subtasks (task_id, title, is_completed, "order", completed_at)
      VALUES
        ('${t1_4.id}', 'Configure Redis socket volume', true, 0, '${threeDaysAgo.toISOString()}'),
        ('${t1_4.id}', 'Verify cron background jobs', true, 1, '${threeDaysAgo.toISOString()}')
    `);

    // ==========================================
    // 2. PROJECT: Personal Health & Fitness
    // ==========================================
    const { rows: [p2] } = await client.query(`
      INSERT INTO projects (name, description, color, icon)
      VALUES ('Personal Health & Fitness', 'Strength training, mobility routines, sleep tracking, and nutrition', 'emerald', 'activity')
      RETURNING id
    `);

    const { rows: p2Stages } = await client.query(`
      INSERT INTO project_stages (project_id, name, "order", color_accent, is_done_stage)
      VALUES 
        ('${p2.id}', 'Backlog', 0, 'slate', false),
        ('${p2.id}', 'Planned', 1, 'sky', false),
        ('${p2.id}', 'Active', 2, 'emerald', false),
        ('${p2.id}', 'Done', 3, 'slate', true)
      RETURNING id, name
    `);
    const s2 = Object.fromEntries(p2Stages.map((s) => [s.name, s.id]));

    // Task 2.1: Today pinned
    const { rows: [t2_1] } = await client.query(`
      INSERT INTO tasks (project_id, stage_id, title, description, priority, start_date, end_date, is_pinned_today, estimated_minutes)
      VALUES (
        '${p2.id}', '${s2["Active"]}',
        'Upper body strength workout: Bench press & weighted pull-ups',
        'Progressive overload session focusing on 4x6 working sets with 90s rest intervals',
        'high', '${today.toISOString()}', '${todayEnd.toISOString()}', true, 60
      ) RETURNING id
    `);
    await client.query(`
      INSERT INTO subtasks (task_id, title, is_completed, "order", completed_at)
      VALUES
        ('${t2_1.id}', '10m shoulder mobility warmup', true, 0, '${today.toISOString()}'),
        ('${t2_1.id}', 'Bench press 4x6 working sets', true, 1, '${today.toISOString()}'),
        ('${t2_1.id}', 'Weighted pull-ups 3x8', false, 2, NULL),
        ('${t2_1.id}', 'Cool-down and foam rolling', false, 3, NULL)
    `);

    // Task 2.2: Today unpinned
    const { rows: [t2_2] } = await client.query(`
      INSERT INTO tasks (project_id, stage_id, title, description, priority, start_date, end_date, is_pinned_today, estimated_minutes)
      VALUES (
        '${p2.id}', '${s2["Active"]}',
        'Log weekly 5K aerobic base run and heart rate metrics',
        'Zone 2 endurance run keeping average heart rate strictly under 145 bpm',
        'medium', '${today.toISOString()}', '${todayEnd.toISOString()}', false, 35
      ) RETURNING id
    `);

    // Task 2.3: Planned
    await client.query(`
      INSERT INTO tasks (project_id, stage_id, title, description, priority, start_date, end_date, is_pinned_today)
      VALUES (
        '${p2.id}', '${s2["Planned"]}',
        'Schedule annual dental examination & cleaning',
        'Routine preventive dental hygiene and checkup appointment',
        'low', '${tomorrow.toISOString()}', '${nextWeek.toISOString()}', false
      )
    `);

    // Task 2.4: Done
    await client.query(`
      INSERT INTO tasks (project_id, stage_id, title, description, priority, start_date, end_date, is_pinned_today, completed_at)
      VALUES (
        '${p2.id}', '${s2["Done"]}',
        'Annual fasting blood panel & physician consultation',
        'Review metabolic markers, vitamin D levels, and resting metrics',
        'high', '${fiveDaysAgo.toISOString()}', '${fourDaysAgo.toISOString()}', false, '${fourDaysAgo.toISOString()}'
      )
    `);

    // ==========================================
    // 3. PROJECT: Reading & Knowledge Base
    // ==========================================
    const { rows: [p3] } = await client.query(`
      INSERT INTO projects (name, description, color, icon)
      VALUES ('Reading & Knowledge Base', 'Books, technical papers, engineering notes, and synthesis', 'violet', 'book')
      RETURNING id
    `);

    const { rows: p3Stages } = await client.query(`
      INSERT INTO project_stages (project_id, name, "order", color_accent, is_done_stage)
      VALUES 
        ('${p3.id}', 'To Read', 0, 'slate', false),
        ('${p3.id}', 'Reading', 1, 'amber', false),
        ('${p3.id}', 'Synthesizing', 2, 'violet', false),
        ('${p3.id}', 'Archived', 3, 'emerald', true)
      RETURNING id, name
    `);
    const s3 = Object.fromEntries(p3Stages.map((s) => [s.name, s.id]));

    // Task 3.1: Active reading
    const { rows: [t3_1] } = await client.query(`
      INSERT INTO tasks (project_id, stage_id, title, description, priority, start_date, end_date, is_pinned_today, estimated_minutes)
      VALUES (
        '${p3.id}', '${s3["Reading"]}',
        'Designing Data-Intensive Applications: Chapter 7 (Transactions)',
        'Study snapshot isolation, write skew phenomena, and serializability trade-offs',
        'high', '${yesterday.toISOString()}', '${tomorrow.toISOString()}', true, 90
      ) RETURNING id
    `);
    await client.query(`
      INSERT INTO subtasks (task_id, title, is_completed, "order", completed_at)
      VALUES
        ('${t3_1.id}', 'Read snapshot isolation and multi-version concurrency control', true, 0, '${yesterday.toISOString()}'),
        ('${t3_1.id}', 'Review serializable snapshot isolation (SSI) proof', false, 1, NULL),
        ('${t3_1.id}', 'Export markdown chapter summary to personal vault', false, 2, NULL)
    `);

    // Task 3.2: To read
    await client.query(`
      INSERT INTO tasks (project_id, stage_id, title, description, priority, start_date, end_date, is_pinned_today)
      VALUES (
        '${p3.id}', '${s3["To Read"]}',
        'Database Internals: Storage Engines & B-Tree vs LSM Comparison',
        'Evaluate sequential write amplification factors in append-only logs',
        'medium', '${tomorrow.toISOString()}', '${nextWeek.toISOString()}', false
      )
    `);

    // Task 3.3: Archived
    await client.query(`
      INSERT INTO tasks (project_id, stage_id, title, description, priority, start_date, end_date, is_pinned_today, completed_at)
      VALUES (
        '${p3.id}', '${s3["Archived"]}',
        'Read RFC 7591: OAuth 2.0 Dynamic Client Registration Protocol',
        'Study client metadata registration, endpoint discovery, and secret management',
        'high', '${fourDaysAgo.toISOString()}', '${twoDaysAgo.toISOString()}', false, '${twoDaysAgo.toISOString()}'
      )
    `);

    // ==========================================
    // 4. PROJECT: Personal Finances & Taxes
    // ==========================================
    const { rows: [p4] } = await client.query(`
      INSERT INTO projects (name, description, color, icon)
      VALUES ('Finances & Taxes', 'Quarterly tax filings, expense audits, and investment portfolio review', 'amber', 'wallet')
      RETURNING id
    `);

    const { rows: p4Stages } = await client.query(`
      INSERT INTO project_stages (project_id, name, "order", color_accent, is_done_stage)
      VALUES 
        ('${p4.id}', 'Backlog', 0, 'slate', false),
        ('${p4.id}', 'In Progress', 1, 'amber', false),
        ('${p4.id}', 'Audit Review', 2, 'violet', false),
        ('${p4.id}', 'Completed', 3, 'emerald', true)
      RETURNING id, name
    `);
    const s4 = Object.fromEntries(p4Stages.map((s) => [s.name, s.id]));

    // Task 4.1: Overdue urgent
    const { rows: [t4_1] } = await client.query(`
      INSERT INTO tasks (project_id, stage_id, title, description, priority, start_date, end_date, is_pinned_today, estimated_minutes)
      VALUES (
        '${p4.id}', '${s4["In Progress"]}',
        'Quarterly estimated tax filing preparation & payment voucher',
        'Consolidate deductible cloud hosting receipts and complete payment submission',
        'urgent', '${threeDaysAgo.toISOString()}', '${yesterday.toISOString()}', false, 60
      ) RETURNING id
    `);
    await client.query(`
      INSERT INTO subtasks (task_id, title, is_completed, "order", completed_at)
      VALUES
        ('${t4_1.id}', 'Download credit card expense statement CSVs', true, 0, '${twoDaysAgo.toISOString()}'),
        ('${t4_1.id}', 'Categorize software subscriptions and infrastructure fees', true, 1, '${yesterday.toISOString()}'),
        ('${t4_1.id}', 'Submit payment via government portal and save receipt', false, 2, NULL)
    `);

    // Task 4.2: Backlog
    await client.query(`
      INSERT INTO tasks (project_id, stage_id, title, description, priority, start_date, end_date, is_pinned_today)
      VALUES (
        '${p4.id}', '${s4["Backlog"]}',
        'Annual index fund asset allocation rebalancing',
        'Verify total stock vs bond percentage alignment across brokerage accounts',
        'medium', '${tomorrow.toISOString()}', '${nextWeek.toISOString()}', false
      )
    `);

    // Task 4.3: Completed
    await client.query(`
      INSERT INTO tasks (project_id, stage_id, title, description, priority, start_date, end_date, is_pinned_today, completed_at)
      VALUES (
        '${p4.id}', '${s4["Completed"]}',
        'Audit cloud infrastructure recurring monthly charges',
        'Remove orphaned persistent volume snapshots and unused static IP allocations',
        'medium', '${fiveDaysAgo.toISOString()}', '${threeDaysAgo.toISOString()}', false, '${threeDaysAgo.toISOString()}'
      )
    `);

    // ==========================================
    // 5. PROJECT: Home Automation & IoT
    // ==========================================
    const { rows: [p5] } = await client.query(`
      INSERT INTO projects (name, description, color, icon)
      VALUES ('Home Automation & IoT', 'Home Assistant automations, Zigbee sensors, and power monitoring', 'rose', 'cpu')
      RETURNING id
    `);

    const { rows: p5Stages } = await client.query(`
      INSERT INTO project_stages (project_id, name, "order", color_accent, is_done_stage)
      VALUES 
        ('${p5.id}', 'Ideas', 0, 'slate', false),
        ('${p5.id}', 'Wiring & Setup', 1, 'rose', false),
        ('${p5.id}', 'Configured', 2, 'amber', false),
        ('${p5.id}', 'Operational', 3, 'emerald', true)
      RETURNING id, name
    `);
    const s5 = Object.fromEntries(p5Stages.map((s) => [s.name, s.id]));

    // Task 5.1: Today pinned
    const { rows: [t5_1] } = await client.query(`
      INSERT INTO tasks (project_id, stage_id, title, description, priority, start_date, end_date, is_pinned_today, estimated_minutes)
      VALUES (
        '${p5.id}', '${s5["Wiring & Setup"]}',
        'Install and calibrate mmWave radar presence sensor in workspace',
        'Mount radar sensor, connect USB power, and configure Home Assistant Zigbee2MQTT',
        'high', '${today.toISOString()}', '${todayEnd.toISOString()}', true, 40
      ) RETURNING id
    `);
    await client.query(`
      INSERT INTO subtasks (task_id, title, is_completed, "order", completed_at)
      VALUES
        ('${t5_1.id}', 'Pair device with Sonoff Zigbee coordinator', true, 0, '${today.toISOString()}'),
        ('${t5_1.id}', 'Mount radar bracket at corner wall height', true, 1, '${today.toISOString()}'),
        ('${t5_1.id}', 'Configure occupancy leave delay to 90 seconds', false, 2, NULL)
    `);

    // Task 5.2: Operational Done
    await client.query(`
      INSERT INTO tasks (project_id, stage_id, title, description, priority, start_date, end_date, is_pinned_today, completed_at)
      VALUES (
        '${p5.id}', '${s5["Operational"]}',
        'Whole-house energy monitoring dashboard with InfluxDB & Grafana',
        'Read real-time wattage from smart breaker clamps and plot 24-hour load curves',
        'high', '${fiveDaysAgo.toISOString()}', '${fourDaysAgo.toISOString()}', false, '${fourDaysAgo.toISOString()}'
      )
    `);

    // ==========================================
    // 6. TIME ENTRIES (Last 45 days + TODAY)
    // ==========================================
    console.log("Generating time tracking history...");

    const timeLogsToInsert = [
      // TODAY'S SESSIONS (Total: ~65m, providing instant live stats for today)
      {
        projectId: p1.id,
        taskId: t1_1.id,
        startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 30, 0),
        duration: 1500, // 25 min (Pomodoro 1)
        notes: "Pomodoro focus sprint: NAS archive checksum verification",
      },
      {
        projectId: p2.id,
        taskId: t2_1.id,
        startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 11, 0, 0),
        duration: 1800, // 30 min
        notes: "Heavy bench press 4x6 working sets and mobility warmup",
      },
      {
        projectId: p5.id,
        taskId: t5_1.id,
        startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 14, 15, 0),
        duration: 600, // 10 min
        notes: "Paired radar sensor in Zigbee2MQTT coordinator",
      },
    ];

    // Historical entries across the past 45 days
    const historicalSeeds = [
      { daysAgo: 1, duration: 3600, notes: "WireGuard routing rules debugging", pId: p1.id, tId: t1_2.id },
      { daysAgo: 1, duration: 1800, notes: "Transaction isolation reading session", pId: p3.id, tId: t3_1.id },
      { daysAgo: 2, duration: 2700, notes: "Tax expense categorization", pId: p4.id, tId: t4_1.id },
      { daysAgo: 3, duration: 4200, notes: "Nextcloud Redis setup & testing", pId: p1.id, tId: t1_4.id },
      { daysAgo: 4, duration: 2400, notes: "Fasting blood panel review", pId: p2.id, tId: t2_1.id },
      { daysAgo: 5, duration: 3000, notes: "RFC 7591 dynamic client registration study", pId: p3.id, tId: t3_1.id },
      { daysAgo: 6, duration: 1500, notes: "5K morning aerobic conditioning run", pId: p2.id, tId: t2_2.id },
      { daysAgo: 7, duration: 3600, notes: "Grafana energy dashboard configuration", pId: p5.id, tId: t5_1.id },
      { daysAgo: 8, duration: 2700, notes: "Audit recurring cloud hosting charges", pId: p4.id, tId: t4_1.id },
      { daysAgo: 9, duration: 1800, notes: "Upper body strength session", pId: p2.id, tId: t2_1.id },
      { daysAgo: 11, duration: 3300, notes: "Proxmox storage pool benchmark", pId: p1.id, tId: t1_1.id },
      { daysAgo: 12, duration: 2100, notes: "Database internals reading: LSM Trees", pId: p3.id, tId: t3_1.id },
      { daysAgo: 14, duration: 4800, notes: "Smart breaker clamp wiring", pId: p5.id, tId: t5_1.id },
      { daysAgo: 15, duration: 1500, notes: "Mobility & foam rolling recovery", pId: p2.id, tId: t2_1.id },
      { daysAgo: 17, duration: 3000, notes: "Docker container healthcheck review", pId: p1.id, tId: t1_1.id },
      { daysAgo: 19, duration: 2400, notes: "5K tempo run outdoors", pId: p2.id, tId: t2_2.id },
      { daysAgo: 21, duration: 3600, notes: "Quarterly financial model adjustment", pId: p4.id, tId: t4_1.id },
      { daysAgo: 23, duration: 1800, notes: "Bench press heavy triples", pId: p2.id, tId: t2_1.id },
      { daysAgo: 25, duration: 4500, notes: "Home Assistant YAML automations refactor", pId: p5.id, tId: t5_1.id },
      { daysAgo: 28, duration: 3000, notes: "Distributed consensus literature study", pId: p3.id, tId: t3_1.id },
      { daysAgo: 30, duration: 2700, notes: "Linux kernel tuning and memory limits", pId: p1.id, tId: t1_1.id },
      { daysAgo: 32, duration: 1500, notes: "Recovery walk & stretching", pId: p2.id, tId: t2_1.id },
      { daysAgo: 35, duration: 3900, notes: "NAS ZFS pool scrub verification", pId: p1.id, tId: t1_1.id },
      { daysAgo: 38, duration: 2100, notes: "5K aerobic endurance workout", pId: p2.id, tId: t2_2.id },
      { daysAgo: 40, duration: 3300, notes: "Expense receipts reconciliation", pId: p4.id, tId: t4_1.id },
      { daysAgo: 42, duration: 2400, notes: "Zigbee mesh coordinator antenna tuning", pId: p5.id, tId: t5_1.id },
      { daysAgo: 44, duration: 3600, notes: "Operating systems architecture reading", pId: p3.id, tId: t3_1.id },
    ];

    for (const s of historicalSeeds) {
      const entryDate = new Date(today.getTime() - s.daysAgo * 24 * 3600 * 1000 + 4 * 3600 * 1000);
      timeLogsToInsert.push({
        projectId: s.pId,
        taskId: s.tId,
        startTime: entryDate,
        duration: s.duration,
        notes: s.notes,
      });
    }

    for (const item of timeLogsToInsert) {
      const endTime = new Date(item.startTime.getTime() + item.duration * 1000);
      await client.query(`
        INSERT INTO time_entries (project_id, task_id, start_time, end_time, duration_seconds, notes)
        VALUES ('${item.projectId}', '${item.taskId}', '${item.startTime.toISOString()}', '${endTime.toISOString()}', ${item.duration}, '${item.notes.replace(/'/g, "''")}')
      `);
    }

    // ==========================================
    // 7. ACTIVITY AUDIT LOGS
    // ==========================================
    console.log("Generating activity audit logs...");
    const auditEvents = [
      { pId: p1.id, tId: t1_1.id, action: "create_task", details: JSON.stringify({ taskTitle: "Verify BorgBackup snapshot integrity" }), date: yesterday },
      { pId: p1.id, tId: t1_1.id, action: "log_time", details: JSON.stringify({ durationMinutes: 25, taskTitle: "Verify BorgBackup snapshot integrity" }), date: today },
      { pId: p2.id, tId: t2_1.id, action: "log_time", details: JSON.stringify({ durationMinutes: 30, taskTitle: "Upper body strength workout" }), date: today },
      { pId: p1.id, tId: t1_4.id, action: "complete_task", details: JSON.stringify({ taskTitle: "Deploy Nextcloud 28 container with Redis" }), date: threeDaysAgo },
      { pId: p3.id, tId: t3_1.id, action: "move_stage", details: JSON.stringify({ taskTitle: "Designing Data-Intensive Applications", newStageName: "Reading" }), date: twoDaysAgo },
      { pId: p4.id, tId: t4_1.id, action: "create_task", details: JSON.stringify({ taskTitle: "Quarterly estimated tax filing preparation" }), date: threeDaysAgo },
      { pId: p5.id, tId: t5_1.id, action: "create_task", details: JSON.stringify({ taskTitle: "Install and calibrate mmWave radar presence sensor" }), date: today },
    ];

    for (const evt of auditEvents) {
      await client.query(`
        INSERT INTO activity_logs (project_id, task_id, action, details, created_at)
        VALUES ('${evt.pId}', '${evt.tId}', '${evt.action}', '${evt.details.replace(/'/g, "''")}', '${evt.date.toISOString()}')
      `);
    }

    // ==========================================
    // 8. SAMPLE MCP OAUTH CLIENT
    // ==========================================
    await client.query(`
      INSERT INTO mcp_oauth_clients (client_id, client_secret, client_name, redirect_uris, grant_types, response_types, scope)
      VALUES (
        'claude_desktop_local',
        'mcp_secret_sample_key_987654',
        'Claude Desktop Local Agent',
        '["http://localhost:8080/callback", "https://oauth.pstmn.io/v1/callback"]',
        '["authorization_code", "client_credentials", "refresh_token"]',
        '["code"]',
        'mcp:all'
      ) ON CONFLICT (client_id) DO NOTHING
    `);

    console.log("Mock data seeding completed successfully!");
  } catch (err) {
    console.error("Seed execution failed:", err);
  } finally {
    client.release();
    await pool.end();
  }
}

runSeed();
