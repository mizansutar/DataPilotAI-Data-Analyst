import sqlite3
from datetime import datetime, timezone
from app.config import settings

DB_FILE = settings.project_root / "execution_history.sqlite3"


def init_history():
    with sqlite3.connect(DB_FILE) as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS executions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                thread_id TEXT NOT NULL,
                agent TEXT NOT NULL,
                user_message TEXT NOT NULL,
                response TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)


def save_history(thread_id: str, agent: str, user_message: str, response: str):
    with sqlite3.connect(DB_FILE) as conn:
        conn.execute(
            "INSERT INTO executions (thread_id, agent, user_message, response, created_at) VALUES (?, ?, ?, ?, ?)",
            (thread_id, agent, user_message, response, datetime.now(timezone.utc).isoformat()),
        )


def get_history(limit: int = 50):
    with sqlite3.connect(DB_FILE) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            "SELECT * FROM executions ORDER BY id DESC LIMIT ?", (limit,)
        ).fetchall()
        return [dict(row) for row in rows]
