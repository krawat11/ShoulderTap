import { NextResponse } from "next/server";
import { getAuthSession, unauthorized } from "@/lib/session";
import { getDb } from "@/lib/db";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./data/uploads";

export async function GET() {
  const session = await getAuthSession();
  if (!session?.user?.id) return unauthorized();

  const db = getDb();
  const uploads = db
    .prepare("SELECT * FROM cv_uploads WHERE user_id = ? ORDER BY uploaded_at DESC")
    .all(session.user.id);

  return NextResponse.json(uploads);
}

export async function POST(req: Request) {
  const session = await getAuthSession();
  if (!session?.user?.id) return unauthorized();

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    // Validate file type
    const ext = path.extname(file.name).toLowerCase();
    if (![".pdf", ".docx", ".doc"].includes(ext)) {
      return NextResponse.json({ error: "Only PDF and DOCX files allowed" }, { status: 400 });
    }

    // Validate size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "File too large (max 10MB)" }, { status: 400 });
    }

    // Save file
    const userDir = path.join(UPLOAD_DIR, "cv", session.user.id);
    await mkdir(userDir, { recursive: true });

    const filename = `${uuidv4()}${ext}`;
    const filepath = path.join(userDir, filename);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filepath, buffer);

    // Update DB — mark all existing as not current
    const db = getDb();
    db.prepare("UPDATE cv_uploads SET is_current = 0 WHERE user_id = ?").run(session.user.id);

    const result = db
      .prepare(
        "INSERT INTO cv_uploads (user_id, filename, filepath, filesize, is_current) VALUES (?, ?, ?, ?, 1)"
      )
      .run(session.user.id, file.name, filepath, file.size);

    const upload = db.prepare("SELECT * FROM cv_uploads WHERE id = ?").get(result.lastInsertRowid);

    return NextResponse.json(upload);
  } catch (err: any) {
    console.error("CV upload error:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = await getAuthSession();
  if (!session?.user?.id) return unauthorized();

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const db = getDb();
  db.prepare("DELETE FROM cv_uploads WHERE id = ? AND user_id = ?").run(id, session.user.id);

  return NextResponse.json({ success: true });
}
