import { type NextRequest, NextResponse } from "next/server"

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN

export async function POST(request: NextRequest) {
    try {
        const { chat_ids, message } = await request.json()

        if (!TELEGRAM_BOT_TOKEN) {
            console.warn("TELEGRAM_BOT_TOKEN is not set")
            return NextResponse.json({ error: "Bot token not configured" }, { status: 500 })
        }

        if (!chat_ids || !Array.isArray(chat_ids) || chat_ids.length === 0) {
            return NextResponse.json({ error: "No recipients" }, { status: 400 })
        }

        const results = await Promise.allSettled(
            chat_ids.map((chat_id: number | string) =>
                fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        chat_id,
                        text: message,
                        parse_mode: "HTML",
                    }),
                }),
            ),
        )

        const sent = results.filter((r) => r.status === "fulfilled").length
        const failed = results.filter((r) => r.status === "rejected").length

        console.log(`Notifications sent: ${sent}, failed: ${failed}`)
        return NextResponse.json({ sent, failed })
    } catch (error) {
        console.error("Notify error:", error)
        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}
