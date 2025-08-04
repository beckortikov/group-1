import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")

    let result
    if (userId) {
      result = await sql`
        SELECT t.*,
               u1.username as assignee_name,
               u2.username as creator_name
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
               u2.username as creator_name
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
