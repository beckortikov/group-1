import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function POST(request: NextRequest) {
  try {
    const { userId, tg_chat_id } = await request.json()

    if (!userId || !tg_chat_id) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Обновляем tg_chat_id для пользователя
    const result = await sql`
      UPDATE users 
      SET tg_chat_id = ${tg_chat_id} 
      WHERE id = ${userId} 
      RETURNING *
    `

    if (result.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true, user: result[0] })
  } catch (error) {
    console.error("Update TG ID error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
