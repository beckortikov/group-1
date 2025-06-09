import { NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function POST() {
  try {
    console.log("Starting complete auth reset...")

    // Удаляем ВСЕ записи из таблицы users
    const deletedUsers = await sql`
      DELETE FROM users 
      RETURNING id, username
    `

    console.log("Deleted all users:", deletedUsers)

    // Удаляем все задачи
    const deletedTasks = await sql`
      DELETE FROM tasks 
      RETURNING id, title
    `

    console.log("Deleted all tasks:", deletedTasks)

    // Удаляем все спринты
    await sql`DELETE FROM sprints`

    // Удаляем все комментарии
    await sql`DELETE FROM comments`

    // Удаляем все уведомления
    await sql`DELETE FROM notifications`

    // Удаляем историю задач
    await sql`DELETE FROM task_history`

    console.log("Complete database reset completed")

    return NextResponse.json({
      success: true,
      message: "Все данные успешно сброшены",
      deletedUsers: deletedUsers.length,
      deletedTasks: deletedTasks.length,
    })
  } catch (error) {
    console.error("Error during complete reset:", error)
    return NextResponse.json(
      {
        error: "Failed to reset all data",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
