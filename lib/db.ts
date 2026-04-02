import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DB_PATH = process.env.DATABASE_PATH || "./data/shouldertap.db";

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    // Ensure directory exists
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");

    // Run schema
    const schemaPath = path.join(process.cwd(), "lib", "schema.sql");
    if (fs.existsSync(schemaPath)) {
      const schema = fs.readFileSync(schemaPath, "utf-8");
      db.exec(schema);
    }
  }
  return db;
}

// Ensure user exists in DB (upsert on login)
export function ensureUser(user: {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
}) {
  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM users WHERE id = ?")
    .get(user.id) as { id: string } | undefined;

  if (!existing) {
    db.prepare(
      "INSERT INTO users (id, email, name, image) VALUES (?, ?, ?, ?)"
    ).run(user.id, user.email, user.name || "", user.image || "");

    // Seed default templates for new users
    const defaultTemplates = [
      {
        name: "Cold Introduction",
        subject:
          "Graduate — Open to Opportunities at {Company}",
        body: `Dear {Hiring Manager},

I'm a graduate currently seeking opportunities to contribute to a team that values innovative design and engineering.

After closely following {Company} and the work you do in {Industry}, I'm excited by the possibility of bringing my skills to your team.

I've attached my CV for your review and would welcome the chance to discuss how I might contribute.

Best regards,
{Your Name}`,
        is_active: 1,
      },
      {
        name: "Follow-up",
        subject: "Following up — {Your Name}",
        body: `Dear {Hiring Manager},

I wanted to follow up on my previous email regarding potential opportunities at {Company}. I remain very interested in joining your team and contributing to the innovative work you're doing.

Would you have 15 minutes for a brief call this week?

Best regards,
{Your Name}`,
        is_active: 0,
      },
      {
        name: "Referral Request",
        subject: "Quick question about {Company}'s hiring",
        body: `Hi {Contact Name},

I hope this finds you well. I noticed you work at {Company} and I'm very interested in opportunities within the {Department} team.

Would you be open to a quick chat, or could you point me toward the right person to speak with?

Thanks so much,
{Your Name}`,
        is_active: 0,
      },
    ];

    const insert = db.prepare(
      "INSERT INTO templates (user_id, name, subject, body, is_active) VALUES (?, ?, ?, ?, ?)"
    );
    for (const t of defaultTemplates) {
      insert.run(user.id, t.name, t.subject, t.body, t.is_active);
    }
  } else {
    db.prepare("UPDATE users SET name = ?, image = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(
      user.name || "",
      user.image || "",
      user.id
    );
  }
}
