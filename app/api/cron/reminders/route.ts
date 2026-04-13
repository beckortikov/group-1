import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN

const priorityLabels: Record<string, string> = {
  medium: "🟠 Средний",
  high: "🔴 Высокий",
  urgent: "🔥 Срочный",
}

export async function GET(request: NextRequest) {
  try {
    // Проверка секрета (рекомендуется добавить CRON_SECRET в .env.local)
    const { searchParams } = new URL(request.url)
    const secret = searchParams.get("secret")
    
    // Если секрет настроен, проверяем его
    if (process.env.CRON_SECRET && secret !== process.env.CRON_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!TELEGRAM_BOT_TOKEN) {
      console.error("TELEGRAM_BOT_TOKEN is not configured")
      return NextResponse.json({ error: "Bot token not configured" }, { status: 500 })
    }

    // Получаем всех пользователей с tg_chat_id и их невыполненные задачи
    // Фильтруем задачи: статус не 'completed'
    const usersWithTasks = await sql`
      SELECT 
        u.id, 
        u.username, 
        u.tg_chat_id,
        (
          SELECT json_agg(json_build_object(
            'id', t.id, 
            'title', t.title, 
            'priority', t.priority,
            'status', t.status
          ))
          FROM tasks t
          WHERE t.assignee_id = u.id AND t.status != 'completed'
        ) as tasks
      FROM users u
      WHERE u.tg_chat_id IS NOT NULL 
      AND EXISTS (
        SELECT 1 FROM tasks t2 
        WHERE t2.assignee_id = u.id AND t2.status != 'completed'
      )
    `

    const results = {
      total_users: usersWithTasks.length,
      sent: 0,
      failed: 0,
      skipped: 0,
      errors: [] as string[]
    }

    for (const user of usersWithTasks) {
      const tasksList = user.tasks as any[]
      
      if (!tasksList || tasksList.length === 0) {
        results.skipped++
        continue
      }

      const count = tasksList.length
      const tasksText = tasksList
        .map((t, i) => `${i + 1}. <b>${t.title}</b> (${priorityLabels[t.priority] || t.priority})`)
        .join("\n")

      const message = `📅 <b>Напоминание о задачах на сегодня</b>\n\n` +
                      `У вас есть <b>${count}</b> невыполненных задач:\n\n` +
                      `${tasksText}\n\n` +
                      `Удачного дня! 🚀`

      try {
        const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: user.tg_chat_id,
            text: message,
            parse_mode: "HTML",
          }),
        })

        if (response.ok) {
          results.sent++
        } else {
          const errData = await response.json().catch(() => ({ description: "Unknown error" }))
          results.failed++
          results.errors.push(`Failed for ${user.username}: ${errData.description || "Unknown error"}`)
        }
      } catch (e: any) {
        results.failed++
        results.errors.push(`Error for ${user.username}: ${e.message}`)
      }
    }

    return NextResponse.json(results)
  } catch (error) {
    console.error("Cron reminder error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
