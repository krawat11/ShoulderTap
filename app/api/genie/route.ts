import { NextResponse } from "next/server";
import { getAuthSession, unauthorized } from "@/lib/session";
import { getDb } from "@/lib/db";
import { writeFile, mkdir, readFile } from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./data/uploads";

export async function GET() {
  const session = await getAuthSession();
  if (!session?.user?.id) return unauthorized();

  const db = getDb();
  const samples = db
    .prepare("SELECT * FROM genie_samples WHERE user_id = ? ORDER BY uploaded_at DESC")
    .all(session.user.id);

  return NextResponse.json(samples);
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

    const ext = path.extname(file.name).toLowerCase();
    if (![".pdf", ".docx", ".doc", ".txt", ".md"].includes(ext)) {
      return NextResponse.json({ error: "Unsupported file type" }, { status: 400 });
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "File too large (max 5MB)" }, { status: 400 });
    }

    const userDir = path.join(UPLOAD_DIR, "genie", session.user.id);
    await mkdir(userDir, { recursive: true });

    const filename = `${uuidv4()}${ext}`;
    const filepath = path.join(userDir, filename);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filepath, buffer);

    // Rough word count for text files
    let wordCount = 0;
    if ([".txt", ".md"].includes(ext)) {
      const text = buffer.toString("utf-8");
      wordCount = text.split(/\s+/).filter(Boolean).length;
    } else {
      // Estimate for binary files
      wordCount = Math.floor(file.size / 6);
    }

    const db = getDb();
    const result = db
      .prepare(
        "INSERT INTO genie_samples (user_id, filename, filepath, filesize, word_count) VALUES (?, ?, ?, ?, ?)"
      )
      .run(session.user.id, file.name, filepath, file.size, wordCount);

    const sample = db.prepare("SELECT * FROM genie_samples WHERE id = ?").get(result.lastInsertRowid);

    return NextResponse.json(sample);
  } catch (err: any) {
    console.error("Genie upload error:", err);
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
  db.prepare("DELETE FROM genie_samples WHERE id = ? AND user_id = ?").run(id, session.user.id);

  return NextResponse.json({ success: true });
}
