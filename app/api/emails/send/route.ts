import { NextResponse } from "next/server";
import { getAuthSession, unauthorized } from "@/lib/session";
import { getDb } from "@/lib/db";
import { sendGmail } from "@/lib/gmail";

export async function POST(req: Request) {
  const session = await getAuthSession();
  if (!session?.user?.id || !session.accessToken) return unauthorized();

  const { recipients, subject, bodyTemplate } = await req.json();

  if (!recipients?.length || !subject || !bodyTemplate) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const db = getDb();

  // Get user settings
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(session.user.id) as any;

  // Get already-sent emails for duplicate check
  const alreadySent = db
    .prepare("SELECT LOWER(recipient_email) as email FROM sent_emails WHERE user_id = ?")
    .all(session.user.id) as { email: string }[];
  const sentSet = new Set(alreadySent.map((r) => r.email));

  // Get current CV
  const cv = db
    .prepare("SELECT filepath, filename FROM cv_uploads WHERE user_id = ? AND is_current = 1")
    .get(session.user.id) as { filepath: string; filename: string } | undefined;

  // Daily limit check
  const today = new Date().toISOString().split("T")[0];
  const sentToday = db
    .prepare("SELECT COUNT(*) as count FROM sent_emails WHERE user_id = ? AND DATE(sent_at) = ?")
    .get(session.user.id, today) as { count: number };

  const dailyLimit = user?.daily_limit || 25;
  let remainingToday = dailyLimit - sentToday.count;

  const results: Array<{ email: string; company: string; status: string; reason?: string }> = [];

  for (const r of recipients) {
    const email = r.email?.trim().toLowerCase();
    if (!email) {
      results.push({ email: r.email, company: r.company, status: "skipped", reason: "invalid email" });
      continue;
    }

    // Duplicate check
    if (sentSet.has(email)) {
      results.push({ email, company: r.company, status: "skipped", reason: "already contacted" });
      continue;
    }

    // Daily limit
    if (remainingToday <= 0) {
      results.push({ email, company: r.company, status: "skipped", reason: "daily limit reached" });
      continue;
    }

    // Personalise
    const personalSubject = subject
      .replace(/\{Company\}/g, r.company || "")
      .replace(/\{Your Name\}/g, user?.name || session.user.name || "");

    const personalBody = bodyTemplate
      .replace(/\{Company\}/g, r.company || "")
      .replace(/\{Role\}/g, r.role || "")
      .replace(/\{Industry\}/g, r.industry || "")
      .replace(/\{Hiring Manager\}/g, r.hm || "Recruitment Team")
      .replace(/\{Your Name\}/g, user?.name || session.user.name || "")
      .replace(/\{Department\}/g, r.role || "")
      .replace(/\{Contact Name\}/g, r.hm || "there");

    try {
      const gmailResult = await sendGmail({
        accessToken: session.accessToken,
        from: session.user.email!,
        to: email,
        subject: personalSubject,
        body: personalBody + (user?.signature ? "\n\n" + user.signature : ""),
        replyTo: user?.reply_to || undefined,
        attachmentPath: cv?.filepath,
        attachmentName: cv?.filename,
      });

      // Log to DB
      db.prepare(
        `INSERT INTO sent_emails (user_id, recipient_email, company, subject, body, status, gmail_message_id)
         VALUES (?, ?, ?, ?, ?, 'delivered', ?)`
      ).run(
        session.user.id,
        email,
        r.company || "",
        personalSubject,
        personalBody,
        gmailResult.id || ""
      );

      sentSet.add(email); // Prevent duplicates within same batch
      remainingToday--;
      results.push({ email, company: r.company, status: "sent" });

      // Random delay between sends if enabled (2-5s)
      if (user?.random_delay && recipients.indexOf(r) < recipients.length - 1) {
        await new Promise((res) => setTimeout(res, 2000 + Math.random() * 3000));
      }
    } catch (err: any) {
      const reason = err?.message?.includes("401")
        ? "auth expired — please sign in again"
        : err?.message || "send failed";
      results.push({ email, company: r.company, status: "failed", reason });
    }
  }

  const sent = results.filter((r) => r.status === "sent").length;
  const skipped = results.filter((r) => r.status === "skipped").length;
  const failed = results.filter((r) => r.status === "failed").length;

  return NextResponse.json({ results, summary: { sent, skipped, failed } });
}
