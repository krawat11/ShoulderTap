# ShoulderTap — Cold Outreach Studio

AI-powered cold email outreach built for graduate job seekers. Send personalised emails at scale from your own Gmail account.

## Quick Start (Local Dev)

```bash
git clone <your-repo>
cd shouldertap
npm install
npm run setup     # interactive .env wizard
npm run dev       # http://localhost:3000
```

## What You Need to Do (Step by Step)

### Step 1: Create a Google Cloud Project

1. Go to **https://console.cloud.google.com**
2. Click the project dropdown (top bar) → **New Project**
3. Name it `ShoulderTap`, click **Create**
4. Make sure the new project is selected in the dropdown

### Step 2: Enable the Gmail API

1. In Google Cloud Console, go to **APIs & Services → Library**
2. Search for **Gmail API**
3. Click it → click **Enable**

### Step 3: Set Up OAuth Consent Screen

1. Go to **APIs & Services → OAuth consent screen**
2. Choose **External** → click **Create**
3. Fill in:
   - **App name:** `ShoulderTap`
   - **User support email:** your email
   - **Developer contact email:** your email
4. Click **Save and Continue**
5. On the **Scopes** page, click **Add or Remove Scopes** and add:
   - `openid`
   - `email`  
   - `profile`
   - `https://www.googleapis.com/auth/gmail.send`
   - `https://www.googleapis.com/auth/gmail.readonly`
6. Click **Save and Continue**
7. On **Test users**, click **Add Users** and add your own email
8. Click **Save and Continue** → **Back to Dashboard**

### Step 4: Create OAuth Credentials

1. Go to **APIs & Services → Credentials**
2. Click **Create Credentials → OAuth 2.0 Client ID**
3. Application type: **Web application**
4. Name: `ShoulderTap Web`
5. Under **Authorized redirect URIs**, add:
   - `http://localhost:3000/api/auth/callback/google` (for local dev)
   - `https://YOUR-DEPLOYED-URL/api/auth/callback/google` (add this after deploying)
6. Click **Create**
7. **Copy the Client ID and Client Secret** — you'll need these next

### Step 5: Configure & Run Locally

```bash
npm run setup
```

This will ask for your Client ID and Client Secret, then generate `.env.local` for you. Then:

```bash
npm install
npm run dev
```

Open **http://localhost:3000**. You should see the login page. Sign in with the Google account you added as a test user.

### Step 6: Deploy to Railway

1. Push your code to a **GitHub repository**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/shouldertap.git
   git push -u origin main
   ```

2. Go to **https://railway.app** and sign in with GitHub

3. Click **New Project → Deploy from GitHub Repo** → select your `shouldertap` repo

4. Once deployed, go to your service → **Settings → Volumes**:
   - Click **Add Volume**
   - Mount path: `/data`
   - This gives you persistent storage for the SQLite database and uploaded files

5. Go to **Variables** tab and add these environment variables:
   ```
   GOOGLE_CLIENT_ID=your-client-id
   GOOGLE_CLIENT_SECRET=your-client-secret
   NEXTAUTH_URL=https://your-app-name.up.railway.app
   NEXTAUTH_SECRET=run-openssl-rand-base64-32-and-paste
   DATABASE_PATH=/data/shouldertap.db
   UPLOAD_DIR=/data/uploads
   DATA_DIR=/data
   ```

6. Railway will auto-deploy. Note your URL (e.g., `https://shouldertap-production.up.railway.app`)

7. Go back to **Google Cloud Console → Credentials → your OAuth client** and add the redirect URI:
   ```
   https://your-railway-url/api/auth/callback/google
   ```

### Step 7: Make It Public (Google OAuth Verification)

While in **Testing** mode, only users you've manually added as test users can sign in (max 100). To open it to everyone:

1. Go to **Google Cloud Console → OAuth consent screen**
2. Click **Publish App**
3. Because `gmail.send` is a restricted scope, Google will ask you to verify. You'll need:
   - Your deployed app URL (homepage)
   - A privacy policy URL (already built: `https://your-url/privacy`)
   - A short YouTube video showing how the app works and uses Gmail (screen recording of the flow: login → compose → send)
4. Submit for verification — takes **2-4 weeks**
5. While waiting, you can add up to 100 test users manually

## Project Structure

```
app/
  api/
    auth/[...nextauth]/  → Google OAuth handler
    templates/            → CRUD for email templates
    emails/send/          → Send emails via Gmail API
    emails/sent/          → Get sent email history
    cv/                   → CV file uploads
    genie/                → Writing sample uploads
    settings/             → User preferences
    dashboard/            → Stats endpoint
  login/                  → Sign-in page
  privacy/                → Privacy policy (needed for Google)
  page.tsx                → Main app (redirects to login if not authed)
components/
  Dashboard.tsx           → Full app UI (sidebar, all tabs)
  Icons.tsx               → SVG icon components
  constants.ts            → Industries, roles, countries lists
  hooks.ts                → API fetch helpers
lib/
  auth.ts                 → NextAuth config with token refresh
  db.ts                   → SQLite connection + user seeding
  gmail.ts                → Gmail API send helper
  schema.sql              → Database schema
  session.ts              → Auth session helper
```

## Tech Stack

- **Next.js 14** (App Router, standalone output)
- **NextAuth.js** (Google OAuth with offline refresh tokens)
- **Gmail API** (send emails with attachments)
- **SQLite** via better-sqlite3 (persistent, serverful)
- **Railway** (recommended deployment)
