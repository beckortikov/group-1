// Migration script: creates comment_attachments table
const { neon } = require("@neondatabase/serverless")
require("dotenv").config({ path: ".env.local" })

const sql = neon(process.env.DATABASE_URL)

async function migrate() {
    try {
        console.log("Creating comment_attachments table...")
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
        console.log("✅ Table comment_attachments created successfully!")
        process.exit(0)
    } catch (error) {
        console.error("❌ Migration failed:", error.message)
        process.exit(1)
    }
}

migrate()
