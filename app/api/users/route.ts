import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function GET() {
  try {
    // Получаем уникальных пользователей, исключая дубликаты
    const users = await sql`
      SELECT DISTINCT ON (username) id, telegram_id, username, role, created_at, tg_chat_id
      FROM users 
      ORDER BY username, created_at DESC
    `

    return NextResponse.json({ users })
  } catch (error) {
    console.error("Error fetching users:", error)
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const userData = await request.json()

    const user = await sql`
      INSERT INTO users (telegram_id, username, role)
      VALUES (${userData.telegram_id}, ${userData.username}, ${userData.role})
      RETURNING id, telegram_id, username, role, created_at
    `

    return NextResponse.json({ user: user[0] })
  } catch (error) {
    console.error("Error creating user:", error)
    return NextResponse.json({ error: "Failed to create user" }, { status: 500 })
  }
}
