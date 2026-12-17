# DevMind AI Backend Handoff

This bundle contains the DevMind AI Express backend only, prepared for integration into another project. It does not include the original frontend, local `node_modules`, personal Git metadata, local environment files, repository-specific evaluation reports/datasets, or ad-hoc developer scripts.

## Stack

- Node.js 24.12.0 or newer
- Express 5 (CommonJS)
- PostgreSQL with the `vector` extension (pgvector)
- Drizzle ORM and SQL migrations
- Firebase Admin SDK for ID-token verification
- GitHub REST API for repository access
- Gemini and/or Ollama for generation; Ollama embeddings use 768 dimensions

## Setup

1. Copy this `server` folder into your project.
2. Install Node.js 24.12.0 or newer.
3. From the `server` directory, install dependencies:

   ```bash
   npm ci
   ```

4. Create your own environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

5. Configure your own PostgreSQL database with pgvector, Firebase project/service account, GitHub token, and model provider credentials in `.env`. Do not reuse another developer's credentials.
6. Run migrations and start the API:

   ```bash
   npm run db:migrate
   npm run dev
   ```

7. The API runs the indexing worker in-process by default (`RUN_WORKER=true`), so step 6 is enough.
   Only if you set `RUN_WORKER=false` do you need a dedicated worker in a second terminal:

   ```bash
   npm run worker
   ```

   Embeddings use Ollama by default (`ollama pull nomic-embed-text`). To use Gemini instead, set
   `EMBEDDING_PROVIDER=gemini` and `GEMINI_API_KEY`; changing provider requires re-indexing repositories.

8. Run backend tests:

   ```bash
   npm test
   ```

The API defaults to `http://localhost:5000`; health endpoints are `/health` and `/ready`. API routes are prefixed with `/api`. See `docs/API.md` and `docs/FIREBASE_AUTH_SETUP.md`.

## Important integration notes

- The backend expects Firebase ID tokens in `Authorization: Bearer <token>` for protected routes. Configure Firebase Authentication for your own project.
- Set `CLIENT_ORIGIN` to the exact origin of your teammate's frontend (for example `http://localhost:5173`).
- Use a separate PostgreSQL database owned by the teammate/team. Migrations create the backend schema; do not point this package at another person's production database.
- Set `GITHUB_TOKEN` to a token controlled by the teammate/team. The backend does not contain a hard-coded personal repository connection; repository connections are stored in the database, not in this ZIP.
- Gemini and Ollama configuration are server-side. Never expose API keys in frontend variables.
- `EMBEDDING_DIMENSIONS` must remain `768` to match the SQL vector schema.
- Run the API and worker from this `server` directory so relative credential paths resolve correctly.
- This bundle is backend-only. Your teammate will need to adapt the frontend API client/base URL and Firebase web configuration to this backend.

## Included

- Express API source and middleware
- Drizzle schema and SQL migrations
- Backend automated tests
- Package manifest and lockfile
- API, architecture, security, and Firebase setup documentation
- Safe `.env.example` template
