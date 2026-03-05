import { type NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.DATABASE_URL!)

export async function DELETE(
    request: NextRequest,
    { params }: { params: { id: string } },
) {
    try {
        const commentId = params.id

        if (!commentId) {
            return NextResponse.json({ error: "Comment ID is required" }, { status: 400 })
        }

        // Attachments are deleted automatically via ON DELETE CASCADE
        await sql`DELETE FROM comments WHERE id = ${commentId}`

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error("Delete comment error:", error)
        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}
