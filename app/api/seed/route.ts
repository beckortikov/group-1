import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function POST() {
  try {
    // Проверяем, есть ли уже данные в таблице users
    const userCount = await sql`SELECT COUNT(*) FROM users`

    if (Number.parseInt(userCount[0].count) === 0) {
      // Создаем главного администратора
      await sql`
        INSERT INTO users (telegram_id, username, role) VALUES
        ('admin_behzod_ortiqov', 'Behzod Ortiqov', 'admin')
      `

      return NextResponse.json({
        message: "Database seeded with basic data",
        users: 1,
      })
    } else {
      return NextResponse.json({
        message: "Database already has data",
        userCount: userCount[0].count,
      })
    }
  } catch (error) {
    console.error("Database seeding error:", error)
    return NextResponse.json(
      {
        error: "Failed to seed database",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
