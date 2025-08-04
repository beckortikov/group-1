import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function GET() {
  try {
    const result = await sql`
      SELECT s.*, u.username as creator_name
      FROM sprints s
      LEFT JOIN users u ON s.created_by = u.id
      ORDER BY s.created_at DESC
    `

    return NextResponse.json({ sprints: result })
  } catch (error) {
    console.error("Get sprints error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, description, start_date, end_date, created_by } = await request.json()

    if (!name || !start_date || !end_date || !created_by) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Проверяем существование пользователя
    const userCheck = await sql`SELECT id FROM users WHERE id = ${created_by}`

    if (userCheck.length === 0) {
      return NextResponse.json({
        error: "Creator not found",
        details: `User with ID ${created_by} does not exist`
      }, { status: 400 })
    }

    const result = await sql`
      INSERT INTO sprints (name, description, start_date, end_date, created_by)
      VALUES (${name}, ${description}, ${start_date}, ${end_date}, ${created_by})
      RETURNING *
    `

    return NextResponse.json({ sprint: result[0] })
  } catch (error) {
    console.error("Create sprint error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
