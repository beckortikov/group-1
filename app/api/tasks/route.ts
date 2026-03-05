import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")

    // Ensure comment_attachments table exists
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS comment_attachments (
          id SERIAL PRIMARY KEY,
          comment_id INTEGER REFERENCES comments(id) ON DELETE CASCADE,
          file_name VARCHAR(255) NOT NULL,
          file_type VARCHAR(100) NOT NULL,
          file_size INTEGER NOT NULL,
          file_data TEXT NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `
    } catch (_) { /* table may already exist */ }

    let result
    if (userId) {
      result = await sql`
        SELECT t.*,
               u1.username as assignee_name,
               u2.username as creator_name,
               (SELECT COUNT(*) FROM comments c WHERE c.task_id = t.id) AS comments_count,
               (SELECT COUNT(*) FROM comments c2
                INNER JOIN comment_attachments ca ON ca.comment_id = c2.id
                WHERE c2.task_id = t.id) AS attachments_count
        FROM tasks t
        LEFT JOIN users u1 ON t.assignee_id = u1.id
        LEFT JOIN users u2 ON t.creator_id = u2.id
        WHERE t.assignee_id = ${userId}
        ORDER BY t.created_at DESC
      `
    } else {
      result = await sql`
        SELECT t.*,
               u1.username as assignee_name,
               u2.username as creator_name,
               (SELECT COUNT(*) FROM comments c WHERE c.task_id = t.id) AS comments_count,
               (SELECT COUNT(*) FROM comments c2
                INNER JOIN comment_attachments ca ON ca.comment_id = c2.id
                WHERE c2.task_id = t.id) AS attachments_count
        FROM tasks t
        LEFT JOIN users u1 ON t.assignee_id = u1.id
        LEFT JOIN users u2 ON t.creator_id = u2.id
        ORDER BY t.created_at DESC
      `
    }

    return NextResponse.json({ tasks: result })
  } catch (error) {
    console.error("Get tasks error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { title, description, assignee_id, creator_id, priority, deadline } = await request.json()

    if (!title || !assignee_id || !creator_id) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Проверяем существование пользователей
    const [assigneeCheck, creatorCheck] = await Promise.all([
      sql`SELECT id FROM users WHERE id = ${assignee_id}`,
      sql`SELECT id FROM users WHERE id = ${creator_id}`
    ])

    if (assigneeCheck.length === 0) {
      return NextResponse.json({
        error: "Assignee not found",
        details: `User with ID ${assignee_id} does not exist`
      }, { status: 400 })
    }

    if (creatorCheck.length === 0) {
      return NextResponse.json({
        error: "Creator not found",
        details: `User with ID ${creator_id} does not exist`
      }, { status: 400 })
    }

    // Проверяем на дублирование задач (одинаковые title, assignee_id, creator_id в течение последних 5 секунд)
    const duplicateCheck = await sql`
      SELECT id FROM tasks
      WHERE title = ${title}
      AND assignee_id = ${assignee_id}
      AND creator_id = ${creator_id}
      AND created_at > NOW() - INTERVAL '5 seconds'
    `

    if (duplicateCheck.length > 0) {
      return NextResponse.json({
        error: "Duplicate task detected",
        details: "Identical task was created recently, please wait before creating again"
      }, { status: 409 })
    }

    const result = await sql`
      INSERT INTO tasks (title, description, assignee_id, creator_id, priority, deadline, status)
      VALUES (${title}, ${description}, ${assignee_id}, ${creator_id}, ${priority || "medium"}, ${deadline}, 'planned')
      RETURNING *
    `

    return NextResponse.json({ task: result[0] })
  } catch (error) {
    console.error("Create task error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
