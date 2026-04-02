export default function Privacy() {
  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "60px 24px", fontFamily: "'DM Sans', sans-serif", color: "#e8e8ec", background: "#0e0e10", minHeight: "100vh" }}>
      <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>Privacy Policy</h1>
      <p style={{ color: "#8e8e96", marginBottom: 32 }}>Last updated: April 2026</p>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>What ShoulderTap Does</h2>
        <p style={{ color: "#8e8e96", lineHeight: 1.7 }}>
          ShoulderTap is a cold email outreach tool for job seekers. It sends emails from your Gmail account on your behalf using the Gmail API. We only use the <code>gmail.send</code> permission to send emails you explicitly compose and launch.
        </p>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>Data We Collect</h2>
        <p style={{ color: "#8e8e96", lineHeight: 1.7 }}>
          When you sign in with Google, we store your Google account ID, name, email address, and profile picture. We also store the email templates you create, recipient lists you build, and records of emails sent through the platform. CVs and writing samples you upload are stored on our server.
        </p>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>What We Do NOT Do</h2>
        <p style={{ color: "#8e8e96", lineHeight: 1.7 }}>
          We never read your Gmail inbox. We never access emails you didn{"'"}t send through ShoulderTap. We never share, sell, or transfer your data to third parties. We never use your data for advertising.
        </p>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>Data Storage & Security</h2>
        <p style={{ color: "#8e8e96", lineHeight: 1.7 }}>
          Your data is stored on encrypted servers. Google OAuth tokens are stored securely and only used to send emails on your behalf. You can delete your account and all associated data at any time from the Settings page.
        </p>
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>Google API Services User Data Policy</h2>
        <p style={{ color: "#8e8e96", lineHeight: 1.7 }}>
          ShoulderTap{"'"}s use and transfer to any other app of information received from Google APIs will adhere to the{" "}
          <a href="https://developers.google.com/terms/api-services-user-data-policy" style={{ color: "#c8f542" }}>
            Google API Services User Data Policy
          </a>
          , including the Limited Use requirements.
        </p>
      </section>

      <section>
        <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>Contact</h2>
        <p style={{ color: "#8e8e96", lineHeight: 1.7 }}>
          For questions about this privacy policy, please contact the developer.
        </p>
      </section>
    </div>
  );
}
