import { NextResponse } from "next/server";
import { getAuthSession, unauthorized } from "@/lib/session";
import { getDb } from "@/lib/db";

// GET user settings
export async function GET() {
  const session = await getAuthSession();
  if (!session?.user?.id) return unauthorized();

  const db = getDb();
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(session.user.id);

  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
  return NextResponse.json(user);
}

// PUT update settings
export async function PUT(req: Request) {
  const session = await getAuthSession();
  if (!session?.user?.id) return unauthorized();

  const body = await req.json();
  const db = getDb();

  const allowed = ["name", "signature", "daily_limit", "track_opens", "auto_followup", "random_delay", "reply_to"];
  const fields: string[] = [];
  const values: any[] = [];

  for (const key of allowed) {
    if (body[key] !== undefined) {
      fields.push(`${key} = ?`);
      values.push(body[key]);
    }
  }

  if (fields.length === 0) {
    return NextResponse.json({ error: "No valid fields" }, { status: 400 });
  }

  fields.push("updated_at = CURRENT_TIMESTAMP");
  values.push(session.user.id);

  db.prepare(`UPDATE users SET ${fields.join(", ")} WHERE id = ?`).run(...values);

  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(session.user.id);
  return NextResponse.json(user);
}
