import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const userId = params.id

    // Сначала удаляем все задачи пользователя
    await sql`DELETE FROM tasks WHERE assignee_id = ${userId} OR creator_id = ${userId}`

    // Затем удаляем пользователя
    const result = await sql`DELETE FROM users WHERE id = ${userId} RETURNING *`

    if (result.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    return NextResponse.json({ message: "User deleted successfully" })
  } catch (error) {
    console.error("Delete user error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
