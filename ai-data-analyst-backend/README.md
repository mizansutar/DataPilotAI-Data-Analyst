# AI Data Analyst Backend

FastAPI + LangGraph + Gemini + PostgreSQL backend.

## Setup (Windows PowerShell)

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Fill `.env`, then run:

```powershell
uvicorn app.main:app --reload
```

API docs: http://127.0.0.1:8000/docs

## Endpoints

- `POST /api/chat` - Supervisor chooses SQL, ETL or general response
- `POST /api/sql/query` - SQL Agent directly
- `POST /api/etl/run` - ETL Agent directly
- `POST /api/files/upload` - Upload CSV, JSON or Parquet
- `GET /api/files` - List data and output files
- `GET /api/files/download/{filename}?folder=output` - Download a file
- `GET /api/history` - Recent execution history

## Database security

Use a dedicated PostgreSQL account with SELECT-only privileges, not a superuser.
The app also validates SQL with sqlglot, uses read-only transactions, applies a
statement timeout and caps returned rows. Example (run as a DB administrator):

```sql
CREATE ROLE data_analyst LOGIN PASSWORD 'use-a-strong-password';
GRANT CONNECT ON DATABASE agentdb TO data_analyst;
GRANT USAGE ON SCHEMA public TO data_analyst;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO data_analyst;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
GRANT SELECT ON TABLES TO data_analyst;
```

Set `DB_USER=data_analyst` and its password in `.env`.

## Current limitations

Conversation checkpoints are in-memory and reset when the API restarts.
History is stored in a local SQLite file. ETL API extraction reads one JSON
response, not all paginated pages. File storage is local disk. Add authentication,
per-user authorization, durable LangGraph checkpoints and infrastructure-level
outbound network controls before public multi-user deployment.
