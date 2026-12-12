# Ordan Cargo Future Clients

Internal web app that extracts potential clients (Consignee + shipment details) from House Bill of Lading (HBL) PDF files. Product and technical specs live in [`spec/`](spec/).

## Structure

```text
backend/   NestJS API (Node.js 24) — runs on http://localhost:4000
frontend/  Next.js app (browser UI + secure proxy to the backend) — runs on http://localhost:3000
spec/      PRD, architecture, design and milestones
```

The browser only talks to the frontend. Users sign in with a username and password (self sign-up at `/sign-up`) or with Google; the frontend then calls the backend server-to-server with a secret API key. The backend stores data in a Supabase (PostgreSQL) database.

## Requirements

- [Node.js 24](https://nodejs.org/) (`node -v` should print `v24...`)

## First-time setup

1. Install dependencies (from the project folder):

   ```bash
   npm install
   ```

2. Fill in the settings files. Both files already exist (copied from `.env.example`); only fill in the empty values below.

   | File            | Variable                   | What to put                                                    |
   | --------------- | -------------------------- | -------------------------------------------------------------- |
   | `backend/.env`  | `BACKEND_API_KEY`          | A long random string (see below)                               |
   | `frontend/.env` | `BACKEND_API_KEY`          | **The same** string as in `backend/.env`                       |
   | `backend/.env`  | `DATABASE_URL`             | Supabase `ordan-dev` project → Connect → Session pooler string |
   | `backend/.env`  | `DATABASE_DEV_PROJECT_REF` | Supabase `ordan-dev` → Project Settings → General → Project ID |
   | `backend/.env`  | `OPENAI_API_KEY`           | OpenAI dashboard → API keys                                    |
   | `frontend/.env` | `AUTH_SECRET`              | A random string (see below)                                    |
   | `frontend/.env` | `AUTH_GOOGLE_ID`           | Google Cloud → Google Auth Platform → Clients → Client ID      |
   | `frontend/.env` | `AUTH_GOOGLE_SECRET`       | Same OAuth client → Client secret                              |
   | `backend/.env`  | `N8N_WEBHOOK_BASE_URL`     | Optional. `http://localhost:5678` to send events to local n8n  |
   | `backend/.env`  | `N8N_SHARED_SECRET`        | Required with the line above: a random string (see below)      |

   To generate a random key, run this and copy the output:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   `OPENAI_MODEL` and `OPENAI_EXTRACTION_PROMPT_VERSION` can stay empty; the backend then uses its defaults.

3. Accounts (one-time):
   - **Supabase:** two projects, `ordan-dev` (local development) and `ordan-prod` (production, Milestone 6). The database SSL certificate (Project Settings → Database → SSL Configuration → Download certificate) is stored in `backend/src/database/supabase-ca.ts`; it is public, not a secret.
   - **Google OAuth (development):** a Web application client with origin `http://localhost:3000` and redirect URI `http://localhost:3000/api/auth/callback/google`. The consent screen audience is External and published ("In production") so any Google account can sign in.

4. Create the database tables, then add test clients (Development only):

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

   `db:migrate` is safe to run again; it only applies new migrations. `db:seed` refuses to run unless `DATABASE_URL` points to the project in `DATABASE_DEV_PROJECT_REF`.

## Run locally

```bash
npm run dev
```

This starts both apps. Open <http://localhost:3000> and sign in with Google, or create an account with a username and password. Stop with `Ctrl+C`.

Useful local addresses:

- <http://localhost:4000/health> — backend health check (no key needed)
- <http://localhost:3000/dev/components> — design system preview (local development only)

## Checks

```bash
npm test              # backend (unit + e2e) and frontend tests; e2e needs the Supabase settings
npm run lint          # ESLint for both apps
npm run format:check  # Prettier check (npm run format to fix)
```

## Automations (n8n)

Five automations and one error workflow run in [n8n](https://n8n.io) on Docker on the user's Mac (Milestone 15). Only n8n uses Docker; the app itself does not. All emails go to the project's Gmail only.

| Workflow                   | Started by                                      |
| -------------------------- | ----------------------------------------------- |
| `00 — Error Catch-All`     | Any failure in 01–05 (real runs only)           |
| `01 — New client email`    | The backend, when a client is saved as Success  |
| `02 — Weekly status`       | Schedule: Sunday 09:00, Israel time             |
| `03 — Weekly fix reminder` | Schedule: Sunday 09:00, Israel time             |
| `04 — New user alert`      | The backend, on sign-up or first Google sign-in |
| `05 — Hot lead check`      | Workflow 01, without waiting for it (AI Agent)  |

Step-by-step build guides for each workflow are in [`automations/guides/`](automations/guides/), and the code of each Code node is in [`automations/n8n-snippets/`](automations/n8n-snippets/).

### Start (after every restart of the computer)

1. Open **Docker Desktop**, then start n8n (the container is named `n8n`):

   ```bash
   docker start n8n
   ```

2. Open <http://localhost:5678> and check that n8n loads.
3. In a **new** Terminal window, open the tunnel and leave the window open:

   ```bash
   ngrok http --url=backlight-badness-banish.ngrok-free.dev 5678
   ```

   The window must show `Session Status online`. The address is fixed, so nothing needs to change in Vercel.

4. Check <https://backlight-badness-banish.ngrok-free.dev>. The free ngrok plan first shows a warning page (click **Visit Site**), then the n8n sign-in page.

Weekly emails (02, 03) are sent only if the computer and n8n are on at Sunday 09:00; otherwise run them by hand in n8n. When n8n or ngrok is off, the app keeps working, but no new-client or new-user emails are sent, not even later. The backend logs `n8n_notify_failed`.

To stop: `Ctrl+C` in the ngrok window, then `docker stop n8n`.

### Important: back up before changing the container

The `n8n` container was started without a Docker volume, so the workflows and credentials live **only inside it**. Never delete or re-create the container without a backup first.

### Back up the workflows

The files in [`automations/workflows/`](automations/workflows/) are backup copies only; n8n does not read them. To refresh them after a change in n8n:

```bash
docker exec n8n sh -c 'rm -rf /tmp/wf && mkdir -p /tmp/wf && n8n export:workflow --all --separate --pretty --output=/tmp/wf/'
docker cp n8n:/tmp/wf/. /tmp/n8n-export/
```

Then copy each workflow to its numbered file name in `automations/workflows/`, and replace the Gmail address with `YOUR_GMAIL` before committing. `npm test` fails if a file has a Gmail address, an API key or the ngrok address. Credentials (Gmail SMTP, Header Auth, OpenAI) are never exported, only their names.

### Restore from the backup

1. Copy the files into the container and import them:

   ```bash
   docker cp automations/workflows/. n8n:/tmp/restore/
   docker exec n8n n8n import:workflow --separate --input=/tmp/restore/
   ```

2. In n8n, create the credentials again with the same names (`SMTP account`, `Header Auth account`, `OpenAI - Ordan hot lead`) and select them in each node.
3. Replace `YOUR_GMAIL` with the project's Gmail address in the email nodes (From and To).
4. Save and **Publish** every workflow.

## Production deployment

Production runs on two Vercel projects connected to this GitHub repository. Every push to `main` deploys automatically, and Vercel skips a project whose code did not change. The app uses no Docker and no GitHub Actions (only the local n8n runs on Docker, see Automations).

Production settings live only in Vercel, with the secret values stored as Secret and limited to the Production environment. They are never stored in this repository or in a local file. Preview deployments get none of them.

### Backend project (Root Directory: `backend`)

| Variable               | Value                                                             |
| ---------------------- | ----------------------------------------------------------------- |
| `DATABASE_URL`         | Supabase `ordan-prod` → Session pooler                            |
| `BACKEND_API_KEY`      | New random key, different from local                              |
| `OPENAI_API_KEY`       | OpenAI key for Production                                         |
| `MAX_UPLOAD_BYTES`     | `4194304`                                                         |
| `OPENAI_TIMEOUT_MS`    | `60000`                                                           |
| `LOG_LEVEL`            | `info`                                                            |
| `N8N_WEBHOOK_BASE_URL` | `https://backlight-badness-banish.ngrok-free.dev` (no `/webhook`) |
| `N8N_SHARED_SECRET`    | The same random string as in the n8n Header Auth credential       |

Do not set `DATABASE_DEV_PROJECT_REF` or `API_PORT`. Set the Function region to the one closest to `ordan-prod`.

### Frontend project (Root Directory: `frontend`, same region)

| Variable             | Value                                                  |
| -------------------- | ------------------------------------------------------ |
| `BACKEND_API_URL`    | Production address of the backend project (`https://`) |
| `BACKEND_API_KEY`    | **The same** key as in the backend project             |
| `AUTH_SECRET`        | New random string, different from local                |
| `AUTH_GOOGLE_ID`     | Production OAuth client → Client ID                    |
| `AUTH_GOOGLE_SECRET` | Production OAuth client → Client secret                |

### Google OAuth (Production)

A separate Web application client, with origin `https://<frontend address>` and redirect URI `https://<frontend address>/api/auth/callback/google`. After changing these variables, redeploy the frontend.

### Database migrations on Production

Migrations never run automatically during a build. The order for any change is:

1. Write the migration and test it on Development (`npm run db:migrate`).
2. Before pushing, run it on Production, only after explicit approval:

   ```bash
   npm run db:migrate:prod
   ```

   Paste the `ordan-prod` Session pooler connection string into the hidden prompt, check the project ID shown, and type `yes`. The string is not saved or displayed. The command refuses the Development project, and prints the tables, indexes and RLS state when it finishes.

3. Push to GitHub. Vercel then deploys the version that depends on the change.

The old version keeps running between steps 2 and 3, so a migration must stay compatible with it.

### Keeping it running

- On the Supabase free plan, `ordan-prod` pauses after a week of low activity. Reactivate it with **Resume project** in the dashboard.
- Logs are in Vercel → the project → Logs. On the Hobby plan they are kept for one hour. For a permanent history, use the activity log below.

### Activity log

Every sign-up, sign-in (including failed ones), upload result, client edit and client delete is saved in the `activity_logs` table, and kept forever.

To view it: Supabase dashboard → the project (`ordan-prod` for Production, the Development project for local work) → **Table Editor** → `activity_logs`. Sort by `created_at` to see the latest first.

Each row shows when (`created_at`, in UTC), who (`user_id`), what (`action`), which client (`client_id`), whether it worked (`result`) and short extra facts (`details`, for example the names of edited fields). Passwords, usernames, emails, document text and edited values are never stored.

To see names instead of user IDs, run this in the **SQL Editor**:

```sql
SELECT a.created_at, COALESCE(u.username, u.email) AS who, a.action, a.client_id, a.result, a.details
FROM activity_logs a
LEFT JOIN users u ON u.id = a.user_id
ORDER BY a.created_at DESC
LIMIT 200;
```

The full history of one client (replace the ID):

```sql
SELECT * FROM activity_logs
WHERE client_id = '00000000-0000-0000-0000-000000000000'
ORDER BY created_at;
```

- The Vercel Hobby plan is for non-commercial use only. Company use requires Pro.

## Security notes

- `.env` files are never committed. `.env.example` files document every variable without values.
- The backend rejects any `/api/v1/*` request without the correct `X-API-Key` (401).
