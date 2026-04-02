import { NextResponse } from "next/server";
import { getAuthSession, unauthorized } from "@/lib/session";
import { getDb } from "@/lib/db";

// GET all templates for user
export async function GET() {
  const session = await getAuthSession();
  if (!session?.user?.id) return unauthorized();

  const db = getDb();
  const templates = db
    .prepare("SELECT * FROM templates WHERE user_id = ? ORDER BY is_active DESC, created_at ASC")
    .all(session.user.id);

  return NextResponse.json(templates);
}

// POST create new template
export async function POST(req: Request) {
  const session = await getAuthSession();
  if (!session?.user?.id) return unauthorized();

  const { name, subject, body } = await req.json();
  if (!name || !subject || !body) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const db = getDb();
  const result = db
    .prepare("INSERT INTO templates (user_id, name, subject, body) VALUES (?, ?, ?, ?)")
    .run(session.user.id, name, subject, body);

  const template = db.prepare("SELECT * FROM templates WHERE id = ?").get(result.lastInsertRowid);
  return NextResponse.json(template);
}

// PUT update template
export async function PUT(req: Request) {
  const session = await getAuthSession();
  if (!session?.user?.id) return unauthorized();

  const { id, name, subject, body, is_active } = await req.json();
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const db = getDb();

  // If setting active, deactivate all others first
  if (is_active === 1) {
    db.prepare("UPDATE templates SET is_active = 0 WHERE user_id = ?").run(session.user.id);
  }

  const fields: string[] = [];
  const values: any[] = [];

  if (name !== undefined) { fields.push("name = ?"); values.push(name); }
  if (subject !== undefined) { fields.push("subject = ?"); values.push(subject); }
  if (body !== undefined) { fields.push("body = ?"); values.push(body); }
  if (is_active !== undefined) { fields.push("is_active = ?"); values.push(is_active); }
  fields.push("updated_at = CURRENT_TIMESTAMP");

  values.push(id, session.user.id);

  db.prepare(`UPDATE templates SET ${fields.join(", ")} WHERE id = ? AND user_id = ?`).run(...values);

  const template = db.prepare("SELECT * FROM templates WHERE id = ?").get(id);
  return NextResponse.json(template);
}

// DELETE template
export async function DELETE(req: Request) {
  const session = await getAuthSession();
  if (!session?.user?.id) return unauthorized();

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const db = getDb();
  db.prepare("DELETE FROM templates WHERE id = ? AND user_id = ? AND is_active = 0").run(id, session.user.id);

  return NextResponse.json({ success: true });
}
