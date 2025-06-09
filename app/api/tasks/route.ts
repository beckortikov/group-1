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
