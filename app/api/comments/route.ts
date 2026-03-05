import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const taskId = searchParams.get("taskId")

    if (!taskId) {
      return NextResponse.json({ error: "taskId is required" }, { status: 400 })
    }

    // First try to create the table if it doesn't exist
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
    } catch (tableErr) {
      // Table might already exist or temporary network issue - continue anyway
      console.warn("ensureTable warning:", tableErr)
    }

    const comments = await sql`
      SELECT
        c.id,
        c.task_id,
        c.user_id,
        c.content,
        c.created_at,
        u.username as author_name,
        COALESCE(
          json_agg(
            CASE WHEN ca.id IS NOT NULL THEN
              json_build_object(
                'id', ca.id,
                'file_name', ca.file_name,
                'file_type', ca.file_type,
                'file_size', ca.file_size,
                'file_data', ca.file_data
              )
            END
          ) FILTER (WHERE ca.id IS NOT NULL),
          '[]'
        ) as attachments
      FROM comments c
      LEFT JOIN users u ON c.user_id = u.id
      LEFT JOIN comment_attachments ca ON ca.comment_id = c.id
      WHERE c.task_id = ${taskId}
      GROUP BY c.id, c.task_id, c.user_id, c.content, c.created_at, u.username
      ORDER BY c.created_at ASC
    `

    return NextResponse.json({ comments })
  } catch (error) {
    console.error("Get comments error:", error)
    // Return empty array instead of 500 so UI doesn't lose existing comments
    return NextResponse.json({ comments: [] })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { task_id, user_id, content } = await request.json()

    if (!task_id || !user_id || !content?.trim()) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const result = await sql`
      INSERT INTO comments (task_id, user_id, content)
      VALUES (${task_id}, ${user_id}, ${content.trim()})
      RETURNING *
    `

    const comment = result[0]

    // Fetch username for the response
    const userResult = await sql`SELECT username FROM users WHERE id = ${user_id}`
    const author_name = userResult[0]?.username || "Unknown"

    return NextResponse.json({
      comment: {
        ...comment,
        author_name,
        attachments: [],
      },
    })
  } catch (error) {
    console.error("Create comment error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
