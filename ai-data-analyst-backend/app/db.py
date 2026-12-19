import psycopg2
from app.config import settings


def connect_db(readonly: bool = True):
    conn = psycopg2.connect(
        host=settings.db_host,
        port=settings.db_port,
        database=settings.db_name,
        user=settings.db_user,
        password=settings.db_password,
        connect_timeout=8,
    )
    conn.set_session(readonly=readonly, autocommit=False)
    return conn


def get_schema_context() -> str:
    conn = connect_db(readonly=True)
    chunks = [f"PostgreSQL schema: {settings.db_schema}"]
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = %s AND table_type = 'BASE TABLE'
                ORDER BY table_name
                """,
                (settings.db_schema,),
            )
            tables = [r[0] for r in cur.fetchall()]
            for table in tables:
                chunks.append(f"\nTABLE: {table}")
                cur.execute(
                    """
                    SELECT column_name, data_type, is_nullable
                    FROM information_schema.columns
                    WHERE table_schema = %s AND table_name = %s
                    ORDER BY ordinal_position
                    """,
                    (settings.db_schema, table),
                )
                for name, dtype, nullable in cur.fetchall():
                    chunks.append(f"- {name}: {dtype}; nullable={nullable}")
                cur.execute(
                    """
                    SELECT kcu.column_name, ccu.table_name, ccu.column_name
                    FROM information_schema.table_constraints tc
                    JOIN information_schema.key_column_usage kcu
                      ON tc.constraint_name = kcu.constraint_name
                     AND tc.table_schema = kcu.table_schema
                    JOIN information_schema.constraint_column_usage ccu
                      ON ccu.constraint_name = tc.constraint_name
                     AND ccu.constraint_schema = tc.constraint_schema
                    WHERE tc.constraint_type = 'FOREIGN KEY'
                      AND tc.table_schema = %s AND tc.table_name = %s
                    """,
                    (settings.db_schema, table),
                )
                fks = cur.fetchall()
                if fks:
                    chunks.append("Foreign keys:")
                    chunks.extend(f"- {col} -> {rt}.{rc}" for col, rt, rc in fks)
        conn.rollback()
        return "\n".join(chunks) if tables else "No tables found in configured schema."
    finally:
        conn.close()


def execute_readonly_sql(query: str) -> dict:
    conn = connect_db(readonly=True)
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT set_config('statement_timeout', %s, true)", (str(settings.sql_timeout_ms),))
            cur.execute(query)
            if cur.description is None:
                raise ValueError("SQL did not return rows.")
            columns = [d[0] for d in cur.description]
            rows = cur.fetchmany(settings.max_query_rows + 1)
            truncated = len(rows) > settings.max_query_rows
            rows = rows[:settings.max_query_rows]
            return {
                "columns": columns,
                "rows": [dict(zip(columns, row)) for row in rows],
                "row_count": len(rows),
                "truncated": truncated,
            }
    finally:
        conn.rollback()
        conn.close()
