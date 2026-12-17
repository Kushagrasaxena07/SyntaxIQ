# SyntaxIQ — Frontend

React 18 + Vite + TypeScript + Tailwind + React Router + Framer Motion + Lucide + Firebase Auth.
Talks to the existing SyntaxIQ backend (`/api/*`) — no endpoints were invented.

## Run
```bash
cp .env.example .env     # fill VITE_FIREBASE_* (same Firebase project the backend verifies against)
npm install
npm run dev              # http://localhost:5173   (backend expected at VITE_API_URL, default http://localhost:5000/api)
npm run build            # type-checks, then builds
```
Enable **Google** and **Email/Password** providers in Firebase Console → Authentication, and add your dev/prod domains to *Authorized domains*.

## Routes
| Path | Page | Auth |
|---|---|---|
| `/` | Landing | public |
| `/login`, `/signup` | Email + Google sign-in | guests only |
| `/app` | Dashboard | protected |
| `/app/repositories`, `/app/repositories/:id` | Management, details, file explorer, job history | protected |
| `/app/assistant` | Streaming AI chat, history, sources, citation audit | protected |
| `/app/search` | Semantic code search | protected |
| `/app/intelligence` | Code intelligence: error debugging, doc generation, PR review, import architecture | protected |
| `/app/settings` | Profile, theme, AI model, GitHub status, account | protected |

## Backend endpoints used
`/auth/me` · `/repositories` (+ `/connect`, `/:id/reindex`, `/:id/files`, `/:id/source`, `/:id/jobs`, DELETE) · `/indexing-jobs/:id` (+ cancel/retry) · `/ai/ask/stream` (SSE: meta/token/done/error) · `/conversations` · `/feedback` · `/search` · `/ai/models` (+ preferences, test) · `/ai/debug` · `/ai/docs` · `/ai/review-pr` · `/repositories/:id/architecture`.

Every backend route in `routes/index.js` is wired to UI except `/health` and `/ready` (ops probes).

## Data the API doesn't provide (handled honestly, not faked)
- **Branch on repo cards** — `GET /repositories` doesn't return `default_branch`. The UI shows it if the field `defaultBranch` is present, and on the detail page once a file is opened. One-line backend change: add `r.default_branch AS "defaultBranch"` to the SELECT in `controllers/repositories.js#list`.
- **Language on repo cards** — derived from the indexed file inventory (`/files`), weighted by chunk count, cached per session.
- **Recent activity** — derived from repository timestamps and conversations (no activity endpoint).
- **GitHub connection** — the backend connects by URL with a server-side token; there is no per-user GitHub OAuth, so Settings shows connected-repository status only.

## Structure
`src/lib` API client, types, highlighting · `src/context` auth/theme/repos/chat state · `src/components` ui, layout, landing · `src/pages` routes.
Theme tokens live in `src/index.css` (CSS variables → Tailwind colors); dark is default, light/system supported, persisted in `localStorage`.

## Running with the backend
1. Start the API (`server`: `npm run dev`, default port 5000) **and** the worker (`npm run worker`) — indexing jobs never progress without it.
2. In `server/.env` set `CLIENT_ORIGIN=http://localhost:5173` (exact origin; CORS rejects anything else) and add your Firebase Admin credentials.
3. **Email verification is enforced** by the API (`REQUIRE_VERIFIED_EMAIL=true` by default): unverified email/password accounts get `403 EMAIL_NOT_VERIFIED` on every call. The app shows a banner with *Resend email* and *I've verified*. Google sign-in accounts are already verified. For local development you may set `REQUIRE_VERIFIED_EMAIL=false`.
