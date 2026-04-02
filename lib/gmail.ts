import { google } from "googleapis";
import fs from "fs";
import path from "path";

interface SendEmailParams {
  accessToken: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  replyTo?: string;
  attachmentPath?: string;
  attachmentName?: string;
}

export async function sendGmail({
  accessToken,
  from,
  to,
  subject,
  body,
  replyTo,
  attachmentPath,
  attachmentName,
}: SendEmailParams) {
  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({ access_token: accessToken });

  const gmail = google.gmail({ version: "v1", auth: oauth2Client });

  const boundary = "stboundary_" + Date.now();
  const headers = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: =?UTF-8?B?${Buffer.from(subject).toString("base64")}?=`,
    `MIME-Version: 1.0`,
  ];

  if (replyTo) {
    headers.push(`Reply-To: ${replyTo}`);
  }

  let mimeBody: string;

  if (attachmentPath && fs.existsSync(attachmentPath)) {
    const fileContent = fs.readFileSync(attachmentPath);
    const base64File = fileContent.toString("base64");
    const ext = path.extname(attachmentName || "").toLowerCase();
    const mimeType =
      ext === ".pdf"
        ? "application/pdf"
        : ext === ".doc"
        ? "application/msword"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    headers.push(`Content-Type: multipart/mixed; boundary="${boundary}"`);
    mimeBody = [
      ...headers,
      "",
      `--${boundary}`,
      `Content-Type: text/plain; charset="UTF-8"`,
      `Content-Transfer-Encoding: base64`,
      "",
      Buffer.from(body).toString("base64"),
      `--${boundary}`,
      `Content-Type: ${mimeType}; name="${attachmentName}"`,
      `Content-Disposition: attachment; filename="${attachmentName}"`,
      `Content-Transfer-Encoding: base64`,
      "",
      base64File,
      `--${boundary}--`,
    ].join("\r\n");
  } else {
    headers.push(`Content-Type: text/plain; charset="UTF-8"`);
    headers.push(`Content-Transfer-Encoding: base64`);
    mimeBody = [...headers, "", Buffer.from(body).toString("base64")].join(
      "\r\n"
    );
  }

  const raw = Buffer.from(mimeBody)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const result = await gmail.users.messages.send({
    userId: "me",
    requestBody: { raw },
  });

  return result.data;
}
