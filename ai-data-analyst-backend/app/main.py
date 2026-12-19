from pathlib import Path
from fastapi import FastAPI, HTTPException, UploadFile, File, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from app.config import settings
from app.models import ChatRequest, AgentRequest, AgentResponse
from app.supervisor import run_supervisor
from app.sql_agent import run_sql_agent
from app.etl_agent import run_etl_agent
from app.history import init_history, save_history, get_history

app = FastAPI(
    title="AI Data Analyst API",
    version="1.0.0",
    description="Supervisor, SQL Analyst and ETL Analyst powered by LangGraph and Gemini.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup():
    settings.data_path.mkdir(parents=True, exist_ok=True)
    settings.output_path.mkdir(parents=True, exist_ok=True)
    init_history()


@app.get("/")
def root():
    return {"name": "AI Data Analyst API", "docs": "/docs", "health": "/health"}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/api/chat", response_model=AgentResponse)
def chat(payload: ChatRequest):
    try:
        result = run_supervisor(payload.message, payload.thread_id)
        save_history(payload.thread_id, result["agent"], payload.message, result["response"])
        return AgentResponse(agent=result["agent"], response=result["response"], thread_id=payload.thread_id)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/api/sql/query", response_model=AgentResponse)
def sql_query(payload: AgentRequest):
    try:
        result = run_sql_agent(payload.message, payload.thread_id)
        save_history(payload.thread_id, "sql", payload.message, result["response"])
        return AgentResponse(agent="sql", response=result["response"], thread_id=payload.thread_id)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/api/etl/run", response_model=AgentResponse)
def etl_run(payload: AgentRequest):
    try:
        response = run_etl_agent(payload.message, payload.thread_id)
        save_history(payload.thread_id, "etl", payload.message, response)
        return AgentResponse(agent="etl", response=response, thread_id=payload.thread_id)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/api/files/upload")
async def upload_file(file: UploadFile = File(...)):
    allowed = {".csv", ".json", ".parquet"}
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in allowed:
        raise HTTPException(status_code=400, detail="Only CSV, JSON and Parquet are supported.")
    filename = Path(file.filename).name
    destination = (settings.data_path / filename).resolve()
    if settings.data_path.resolve() not in destination.parents:
        raise HTTPException(status_code=400, detail="Invalid filename.")
    max_bytes = settings.max_upload_mb * 1024 * 1024
    total = 0
    try:
        with destination.open("wb") as output:
            while True:
                chunk = await file.read(1024 * 1024)
                if not chunk:
                    break
                total += len(chunk)
                if total > max_bytes:
                    output.close()
                    destination.unlink(missing_ok=True)
                    raise HTTPException(status_code=413, detail="Upload exceeds configured size limit.")
                output.write(chunk)
    finally:
        await file.close()
    return {"status": "success", "file_path": f"data/{filename}", "size_bytes": total}


@app.get("/api/files")
def list_files():
    result = []
    for folder in (settings.data_path, settings.output_path):
        for path in folder.iterdir():
            if path.is_file():
                result.append({
                    "name": path.name,
                    "path": str(path.relative_to(settings.project_root)),
                    "size_bytes": path.stat().st_size,
                    "folder": folder.name,
                })
    return {"files": sorted(result, key=lambda x: (x["folder"], x["name"]))}


@app.get("/api/files/download/{filename}")
def download_file(filename: str, folder: str = Query(default="output", pattern="^(data|output)$")):
    safe_name = Path(filename).name
    base = settings.data_path if folder == "data" else settings.output_path
    path = (base / safe_name).resolve()
    if base.resolve() not in path.parents or not path.is_file():
        raise HTTPException(status_code=404, detail="File not found.")
    return FileResponse(path, filename=path.name)


@app.get("/api/history")
def history(limit: int = Query(default=50, ge=1, le=200)):
    return {"items": get_history(limit)}
