import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB

async function ensureTable() {
    await sql`
    CREATE TABLE IF NOT EXISTS comment_attachments (
      id SERIAL PRIMARY KEY,
      comment_id INTEGER REFERENCES comments(id) ON DELETE CASCADE,
      file_name VARCHAR(255) NOT NULL,
      file_type VARCHAR(100) NOT NULL,
      file_size INTEGER NOT NULL,
      file_data TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `
}

export async function POST(request: NextRequest) {
    try {
        const { comment_id, file_name, file_type, file_size, file_data } = await request.json()

        if (!comment_id || !file_name || !file_type || !file_data) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
        }

        if (file_size > MAX_FILE_SIZE) {
            return NextResponse.json(
                { error: "File too large", details: "Maximum file size is 5MB" },
                { status: 413 },
            )
        }

        await ensureTable()

        const result = await sql`
      INSERT INTO comment_attachments (comment_id, file_name, file_type, file_size, file_data)
      VALUES (${comment_id}, ${file_name}, ${file_type}, ${file_size}, ${file_data})
      RETURNING id, comment_id, file_name, file_type, file_size, created_at
    `

        return NextResponse.json({ attachment: result[0] })
    } catch (error) {
        console.error("Upload attachment error:", error)
        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}
