import pg from "pg";

const { Pool } = pg;

const connectionString =
  process.env.DATABASE_URL ||
  "postgresql://daily_user:daily_pass@localhost:5432/daily_db";

async function runSeed() {
  const pool = new Pool({ connectionString });
  const client = await pool.connect();
  try {
    console.log("Checking if seed data is needed...");
    const { rows: existingProjects } = await client.query("SELECT COUNT(*) FROM projects");
    if (parseInt(existingProjects[0].count, 10) > 0) {
      console.log("Database already has projects. Skipping seed.");
      return;
    }

    console.log("Seeding initial personal projects & tasks...");

    // Project 1: Personal Activity Tracker & App
    const { rows: [p1] } = await client.query(`
      INSERT INTO projects (name, description, color, icon)
      VALUES ('Personal Activity App', 'Building personal activity tracker with MCP server & Today Work tab', 'amber', 'sparkles')
      RETURNING id
    `);

    // Stages for Project 1
    const { rows: p1Stages } = await client.query(`
      INSERT INTO project_stages (project_id, name, "order", color_accent, is_done_stage)
      VALUES 
        ('${p1.id}', 'Backlog', 0, 'sky', false),
        ('${p1.id}', 'To Do', 1, 'slate', false),
        ('${p1.id}', 'In Progress', 2, 'amber', false),
        ('${p1.id}', 'Review', 3, 'violet', false),
        ('${p1.id}', 'Done', 4, 'emerald', true)
      RETURNING id, name
    `);

    const stageMap1 = Object.fromEntries(p1Stages.map(s => [s.name, s.id]));

    // Today's dates
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    const yesterday = new Date(now.getTime() - 24 * 3600 * 1000);
    const tomorrow = new Date(now.getTime() + 24 * 3600 * 1000);

    // Tasks for Project 1
    const { rows: [t1] } = await client.query(`
      INSERT INTO tasks (project_id, stage_id, title, description, priority, start_date, end_date, is_pinned_today)
      VALUES (
        '${p1.id}',
        '${stageMap1["In Progress"]}',
        'Build Today''s Work cross-project view',
        'Aggregate all active, pinned, and overdue tasks into a unified dashboard',
        'high',
        '${todayStart.toISOString()}',
        '${todayEnd.toISOString()}',
        true
      )
      RETURNING id
    `);

    // Subtasks for t1
    await client.query(`
      INSERT INTO subtasks (task_id, title, is_completed, "order")
      VALUES
        ('${t1.id}', 'Add semantic status badges (Overdue, Active, Scheduled)', true, 0),
        ('${t1.id}', 'Support in-place stage quick update', false, 1),
        ('${t1.id}', 'Add live stopwatch trigger', false, 2)
    `);

    // Project 2: Cloud Infrastructure & Docker
    const { rows: [p2] } = await client.query(`
      INSERT INTO projects (name, description, color, icon)
      VALUES ('Cloud & Network Ops', 'Internal Docker network, static IPs, and security configurations', 'emerald', 'server')
      RETURNING id
    `);

    const { rows: p2Stages } = await client.query(`
      INSERT INTO project_stages (project_id, name, "order", color_accent, is_done_stage)
      VALUES 
        ('${p2.id}', 'Backlog', 0, 'sky', false),
        ('${p2.id}', 'To Do', 1, 'slate', false),
        ('${p2.id}', 'In Progress', 2, 'amber', false),
        ('${p2.id}', 'Done', 3, 'emerald', true)
      RETURNING id, name
    `);

    const stageMap2 = Object.fromEntries(p2Stages.map(s => [s.name, s.id]));

    // Task for Project 2 (Overdue item to showcase overdue semantic badge)
    await client.query(`
      INSERT INTO tasks (project_id, stage_id, title, description, priority, start_date, end_date, is_pinned_today)
      VALUES (
        '${p2.id}',
        '${stageMap2["To Do"]}',
        'Verify static IP 172.30.0.36 on internal network',
        'Ensure container communicates with database at 172.30.0.37 with zero host ports exposed',
        'urgent',
        '${new Date(yesterday.getTime() - 24 * 3600 * 1000).toISOString()}',
        '${yesterday.toISOString()}',
        false
      )
    `);

    // Initial activity logs
    await client.query(`
      INSERT INTO activity_logs (project_id, action, details)
      VALUES
        ('${p1.id}', 'create_project', '{"name": "Personal Activity App"}'),
        ('${p2.id}', 'create_project', '{"name": "Cloud & Network Ops"}')
    `);

    console.log("Initial seed completed successfully!");
  } catch (err) {
    console.error("Seed failed:", err);
  } finally {
    client.release();
    await pool.end();
  }
}

runSeed();
