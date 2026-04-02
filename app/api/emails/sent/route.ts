import { NextResponse } from "next/server";
import { getAuthSession, unauthorized } from "@/lib/session";
import { getDb } from "@/lib/db";

// GET sent emails for user
export async function GET() {
  const session = await getAuthSession();
  if (!session?.user?.id) return unauthorized();

  const db = getDb();
  const emails = db
    .prepare("SELECT * FROM sent_emails WHERE user_id = ? ORDER BY sent_at DESC")
    .all(session.user.id);

  return NextResponse.json(emails);
}
