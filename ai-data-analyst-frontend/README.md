# AI Data Analyst Frontend

Responsive Next.js + TypeScript dashboard for the FastAPI AI Data Analyst backend.

## Requirements
- Node.js 20.9+
- The FastAPI backend running at `http://127.0.0.1:8000`

## Run on Windows CMD

```cmd
cd /d X:\DA\ai-data-analyst-frontend
npm install
copy .env.local.example .env.local
npm run dev
```

Open http://localhost:3000.

Set `NEXT_PUBLIC_API_URL` in `.env.local` if your backend runs elsewhere. Restart Next.js after changing it.

## Included screens
- Overview dashboard
- AI Assistant (Supervisor)
- SQL Analyst
- ETL Workspace
- Dataset Manager / uploads / downloads
- Execution History
- Settings / API connection status

## Backend contract note
The frontend calls the routes listed in the backend README:
- `POST /api/chat`
- `POST /api/sql/query`
- `POST /api/etl/run`
- `POST /api/files/upload`
- `GET /api/files`
- `GET /api/files/download/{filename}?folder=output`
- `GET /api/history`
- `GET /health`

The exact request fields and response fields can vary between backend revisions. The request adapter in `src/lib/api.ts` currently sends:
- chat: `{ "message": "...", "thread_id": "..." }`
- SQL: `{ "question": "...", "thread_id": "..." }`
- ETL: `{ "instruction": "...", "thread_id": "..." }`

If your FastAPI `/docs` shows different field names, update only the payload builders in `src/lib/api.ts`. The UI includes readable API errors rather than silently pretending requests succeeded.

## CORS
If the browser reports a CORS error, configure FastAPI CORS middleware to allow `http://localhost:3000`. Do not disable browser security. For local development, allow only your frontend origin.

## Production checklist
Before public deployment add authentication, per-user data access, authorization, rate limiting, audit logging, secure file storage, and server-side secret management. Do not put Gemini or database credentials in frontend environment variables.
