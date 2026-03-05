import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function POST(request: NextRequest) {
  try {
    const { telegram_id, username, first_name, last_name, role, tg_chat_id } = await request.json()

    if (!telegram_id || !username) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Проверяем, является ли пользователь главным администратором
    const isMainAdmin = username === "Behzod Ortiqov"
    const userRole = isMainAdmin ? "admin" : role || "participant"

    // Сначала проверяем, существует ли пользователь с таким именем
    const existingUserByName = await sql`
      SELECT * FROM users
      WHERE username = ${username}
      ORDER BY created_at DESC
      LIMIT 1
    `

    let user
    if (existingUserByName.length > 0) {
      // Если пользователь с таким именем существует, используем его
      user = existingUserByName
    } else {
      // Проверяем, существует ли пользователь с таким telegram_id
      const existingUser = await sql`
        SELECT * FROM users
        WHERE telegram_id = ${telegram_id}
      `

      if (existingUser.length > 0) {
        // Обновляем существующего пользователя
        user = await sql`
          UPDATE users
          SET username = ${username}, role = ${userRole}
          WHERE telegram_id = ${telegram_id}
          RETURNING *
        `
      } else {
        // Создаем нового пользователя
        user = await sql`
          INSERT INTO users (telegram_id, username, role)
          VALUES (${telegram_id}, ${username}, ${userRole})
          RETURNING *
        `
      }
    }

    // Обновляем tg_chat_id если передан (реальный Telegram ID из WebApp)
    if (tg_chat_id && user[0]) {
      try {
        await sql`
          ALTER TABLE users ADD COLUMN IF NOT EXISTS tg_chat_id BIGINT
        `
        user = await sql`
          UPDATE users SET tg_chat_id = ${tg_chat_id} WHERE id = ${user[0].id} RETURNING *
        `
      } catch { /* ignore */ }
    }

    return NextResponse.json({ user: user[0] })
  } catch (error) {
    console.error("Auth error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
