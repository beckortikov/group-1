import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const taskId = params.id
    const updates = await request.json()

    // Получаем текущую задачу
    const currentTask = await sql`SELECT * FROM tasks WHERE id = ${taskId}`

    if (currentTask.length === 0) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 })
    }

    // Обновляем задачу
    const result = await sql`
      UPDATE tasks 
      SET 
        title = COALESCE(${updates.title}, title),
        description = COALESCE(${updates.description}, description),
        status = COALESCE(${updates.status}, status),
        priority = COALESCE(${updates.priority}, priority),
        category = COALESCE(${updates.category}, category),
        deadline = COALESCE(${updates.deadline}, deadline),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ${taskId}
      RETURNING *
    `

    return NextResponse.json({ task: result[0] })
  } catch (error) {
    console.error("Update task error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const taskId = params.id

    const result = await sql`DELETE FROM tasks WHERE id = ${taskId} RETURNING *`

    if (result.length === 0) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 })
    }

    return NextResponse.json({ message: "Task deleted successfully" })
  } catch (error) {
    console.error("Delete task error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
