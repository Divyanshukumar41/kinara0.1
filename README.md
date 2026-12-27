# Kinara — Your Personal Memory Journal

Kinara is a private, nature-inspired notebook for notes, journal entries, daily plans, and personal memories. This repository contains a React/Vite frontend and a modular Express/MongoDB API.

## Project layout

```text
kinara-project/
├── backend/     Express API, MongoDB models, authentication, REST routes
├── frontend/    React/Vite application
└── README.md
```

## Requirements

- Node.js 20 or newer
- npm 10 or newer
- MongoDB 6+ (local instance or managed MongoDB Atlas cluster)

## Run locally

### 1. Start MongoDB

Start a local MongoDB server, or create a MongoDB Atlas database and copy its connection string.

### 2. Start the backend

```bash
cd backend
cp .env.example .env
```

Update `backend/.env` with a real `MONGODB_URI` and two different, long, random JWT secrets. Then run:

```bash
npm install
npm run dev
```

The API runs at `http://localhost:5000` by default. Health check: `GET http://localhost:5000/api/health`. Before deploying with `NODE_ENV=production`, run `npm run db:indexes` once after setting the production MongoDB URI; production auto-index creation is disabled by default.

### 3. Start the frontend

In another terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.

## First use

Create an account on `/register`. The backend stores a bcrypt-hashed password and issues a short-lived access token plus a rotating, HTTP-only refresh cookie. Notes, journal entries, plans, and settings are stored in MongoDB and scoped to the signed-in user.

## Backend environment variables

| Variable | Purpose |
|---|---|
| `NODE_ENV` | `development` or `production` |
| `PORT` | API port (default `5000`) |
| `MONGODB_URI` | MongoDB connection string |
| `CLIENT_URL` | Allowed frontend origin; comma-separated origins are supported |
| `JWT_ACCESS_SECRET` | Secret used to sign short-lived access tokens |
| `JWT_REFRESH_SECRET` | Separate secret used to sign refresh tokens |
| `ACCESS_TOKEN_TTL` | Access token lifetime (default `15m`) |
| `REFRESH_TOKEN_TTL` | Default refresh token lifetime (default `7d`) |
| `REFRESH_TOKEN_REMEMBER_TTL` | Remember-me refresh lifetime (default `30d`) |
| `COOKIE_DOMAIN` | Optional cookie domain for a same-site deployment |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Optional SMTP configuration for password reset email |
| `MAIL_FROM` | Password reset sender name/address |
| `MAX_UPLOAD_MB` | Attachment upload size limit (default `10`) |
| `UPLOAD_DIR` | Optional private upload directory |
| `TRUST_PROXY` | Set to `true` only when deployed behind a trusted reverse proxy |

For local development without SMTP, the forgot-password API returns a `resetUrl` only in development mode. In production, configure SMTP; the API never returns the raw reset token.

## Implemented functionality

- Private registration/login, password hashing, access and rotating refresh tokens, logout, remember-me, forgot/reset password, profile preferences.
- Protected API routes and per-user ownership checks for notes, journal entries, plans, and file attachments.
- Notes CRUD, autosave-friendly update endpoint, search, category/color/tag/date filters, sort, favorites, pinning, archive, trash, restore, permanent delete, JSON backup and Markdown export.
- Rich-text editor with headings, emphasis, underline, bulleted/numbered/check lists, text alignment, quotes, links, undo/redo, note colors, word count, reading-time estimate and focus mode.
- Journal CRUD, mood selection, weather field, date filters, chronological timeline and “On This Day” query.
- Plans and tasks, completion toggles, priorities, plan types, due dates, and completion progress.
- Dashboard stats, recent notes, upcoming plans, and month calendar data.
- Authenticated image/document upload endpoint with file type and size restrictions; downloads require authenticated ownership.
- Responsive, mobile-friendly layout and saved theme/editor preferences.

## API overview

All private endpoints require `Authorization: Bearer <accessToken>`. The refresh token is an HTTP-only cookie.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/refresh-token` | Rotate refresh token and issue access token |
| POST | `/api/auth/logout` | Revoke current refresh session |
| POST | `/api/auth/forgot-password` | Request password reset |
| POST | `/api/auth/reset-password` | Reset password |
| GET/PATCH | `/api/auth/me` | Read/update profile preferences |
| GET/POST | `/api/notes` | List/create notes |
| GET/PUT/DELETE | `/api/notes/:id` | Read/update/soft-delete note |
| PATCH | `/api/notes/:id/favorite\|pin\|archive\|restore` | Note actions |
| DELETE | `/api/notes/:id/permanent` | Permanently delete trashed note |
| GET | `/api/notes/export/json` | Export personal notes as JSON |
| GET | `/api/notes/:id/export/markdown` | Export one note as Markdown |
| GET/POST | `/api/journal` | List/create journal entries |
| GET | `/api/journal/on-this-day` | Find past entries for today's month/day |
| GET/POST | `/api/plans` | List/create plans |
| PUT/DELETE | `/api/plans/:id` | Update/delete plan |
| PATCH | `/api/plans/:id/tasks/:taskId/toggle` | Complete/uncomplete a task |
| GET | `/api/dashboard/summary` | Dashboard statistics and recent items |
| GET | `/api/dashboard/calendar?year=2026&month=12` | Calendar data for a month |
| POST | `/api/uploads` | Attach a file to an owned note or journal entry (`multipart/form-data`) |
| GET/DELETE | `/api/uploads/:filename` | Download/remove an owned attachment |

## Docker (local container stack)

Copy `.env.docker.example` to `.env` in the project root, replace both JWT secrets with long random values, then run `docker compose up --build`. Open `http://localhost:8080`. The container stack runs the API in development mode to keep local HTTP cookies and auto-indexing convenient. This compose file is a convenient single-host starter, not a hardened production deployment: add MongoDB authentication or use a managed MongoDB service, configure SMTP, TLS, backups, and persistent private attachment storage before exposing it publicly.

## Tests and build

```bash
cd backend && npm install && npm test
cd ../frontend && npm install && npm run build
```

The backend includes a small Jest utility test as a starting point. Add integration tests for your deployment's MongoDB, cookie, mail, and upload configuration before releasing to users.

## Production deployment checklist

1. Set `NODE_ENV=production`, use HTTPS, use strong unique JWT secrets, and configure a production MongoDB user with least privilege.
2. Set `CLIENT_URL` to the exact trusted frontend origin(s). Do not use wildcard CORS origins with credentials.
3. Configure SMTP and verify password reset delivery. Use a reputable email provider and SPF/DKIM/DMARC for the sender domain.
4. Use a managed private object store (for example, S3-compatible storage) for attachments in a multi-instance deployment. The included disk storage adapter is for local/single-instance deployments and must be replaced or mounted on persistent private storage before horizontal scaling.
5. Configure HTTPS, reverse-proxy limits, backups, database monitoring, log redaction, alerting, and an appropriate retention policy.
6. Run security review, dependency audit, automated tests, and load tests. This source is a production-oriented foundation, not a substitute for deployment-specific security review or operational controls.

## Known follow-up work

The full specification describes additional advanced capabilities that are not complete in this first delivery: true offline-first synchronization/conflict resolution, scheduled reminder delivery/push notifications (a browser print dialog can save an individual note as PDF), rich attachment preview UI, a full custom-folder/tag manager, and comprehensive end-to-end/security/load tests. Upload, Markdown/JSON export, reminders fields, tags, and folders have foundational data/API support where described, but those remaining end-user workflows need implementation and verification before claiming feature parity with the entire specification.
