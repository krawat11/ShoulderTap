import { NextResponse } from "next/server";
import { getAuthSession, unauthorized } from "@/lib/session";
import { getDb } from "@/lib/db";

export async function GET() {
  const session = await getAuthSession();
  if (!session?.user?.id) return unauthorized();

  const db = getDb();
  const uid = session.user.id;

  const totalSent = (db.prepare("SELECT COUNT(*) as c FROM sent_emails WHERE user_id = ?").get(uid) as any).c;
  const totalDelivered = (db.prepare("SELECT COUNT(*) as c FROM sent_emails WHERE user_id = ? AND status = 'delivered'").get(uid) as any).c;
  const totalOpened = (db.prepare("SELECT COUNT(*) as c FROM sent_emails WHERE user_id = ? AND opened = 1").get(uid) as any).c;
  const totalBounced = (db.prepare("SELECT COUNT(*) as c FROM sent_emails WHERE user_id = ? AND status = 'bounced'").get(uid) as any).c;

  // This week
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
  const thisWeek = (db.prepare("SELECT COUNT(*) as c FROM sent_emails WHERE user_id = ? AND sent_at >= ?").get(uid, weekAgo) as any).c;

  // Recent sent emails
  const recentSent = db
    .prepare("SELECT * FROM sent_emails WHERE user_id = ? ORDER BY sent_at DESC LIMIT 20")
    .all(uid);

  // Daily breakdown for chart (last 7 days)
  const dailyBreakdown = db
    .prepare(`
      SELECT DATE(sent_at) as day, COUNT(*) as count
      FROM sent_emails
      WHERE user_id = ? AND sent_at >= ?
      GROUP BY DATE(sent_at)
      ORDER BY day ASC
    `)
    .all(uid, weekAgo) as { day: string; count: number }[];

  return NextResponse.json({
    totalSent,
    totalDelivered,
    totalOpened,
    totalBounced,
    thisWeek,
    openRate: totalDelivered > 0 ? Math.round((totalOpened / totalDelivered) * 100) : 0,
    recentSent,
    dailyBreakdown,
  });
}
