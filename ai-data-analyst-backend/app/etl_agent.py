import ipaddress
import json
import socket
from pathlib import Path
from urllib.parse import urlparse

import pandas as pd
import requests
from langchain_core.tools import tool
from langchain_core.messages import SystemMessage, HumanMessage
from langgraph.graph import StateGraph, START, END
from langgraph.prebuilt import ToolNode
from langgraph.checkpoint.memory import InMemorySaver

from app.config import settings
from app.models import ETLState
from app.llm import get_llm


def safe_path(value: str) -> Path:
    path = Path(value)
    if not path.is_absolute():
        path = settings.project_root / path
    resolved = path.resolve()
    roots = [settings.data_path.resolve(), settings.output_path.resolve()]
    if not any(resolved == root or root in resolved.parents for root in roots):
        raise ValueError("File access is restricted to data/ and output/.")
    return resolved


def read_frame(file_path: str) -> pd.DataFrame:
    path = safe_path(file_path)
    if not path.is_file():
        raise FileNotFoundError(f"Dataset not found: {path}")
    if path.suffix.lower() == ".csv":
        return pd.read_csv(path)
    if path.suffix.lower() == ".json":
        return pd.read_json(path)
    if path.suffix.lower() == ".parquet":
        return pd.read_parquet(path)
    raise ValueError("Supported formats: CSV, JSON, Parquet.")


def save_frame(df: pd.DataFrame, output_filename: str, output_format: str) -> str:
    stem = Path(output_filename).name.rsplit(".", 1)[0]
    fmt = output_format.lower().lstrip(".")
    if not stem or fmt not in {"csv", "json", "parquet"}:
        raise ValueError("Invalid output filename or format.")
    destination = safe_path(str(settings.output_path / f"{stem}.{fmt}"))
    if fmt == "csv":
        df.to_csv(destination, index=False)
    elif fmt == "json":
        df.to_json(destination, orient="records", indent=2)
    else:
        df.to_parquet(destination, index=False)
    return str(destination.relative_to(settings.project_root))


def validate_public_url(url: str):
    parsed = urlparse(url)
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        raise ValueError("Provide a valid HTTP or HTTPS URL.")
    if parsed.hostname.lower() in {"localhost", "localhost.localdomain"}:
        raise ValueError("Local API destinations are blocked.")
    try:
        infos = socket.getaddrinfo(parsed.hostname, parsed.port or (443 if parsed.scheme == "https" else 80))
        for info in infos:
            ip = ipaddress.ip_address(info[4][0])
            if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
                raise ValueError("Private or local API destinations are blocked.")
    except socket.gaierror as exc:
        raise ValueError(f"Could not resolve API host: {exc}") from exc


@tool
def inspect_dataset(file_path: str) -> str:
    """Inspect a CSV, JSON or Parquet dataset and report dimensions, columns, types, null counts and sample rows."""
    try:
        df = read_frame(file_path)
        return json.dumps({
            "status": "success",
            "file_path": file_path,
            "rows": int(len(df)),
            "columns": df.columns.tolist(),
            "dtypes": {k: str(v) for k, v in df.dtypes.items()},
            "missing_values": {k: int(v) for k, v in df.isna().sum().items()},
            "sample": df.head(5).to_dict(orient="records"),
        }, default=str)
    except Exception as exc:
        return json.dumps({"status": "error", "message": str(exc)})


@tool
def extract_api_data(url: str, output_filename: str = "extracted_data", output_format: str = "csv") -> str:
    """Extract a JSON API response and save it under output/. Supports list, object, or results-list response."""
    try:
        validate_public_url(url)
        response = requests.get(url, timeout=25, headers={"Accept": "application/json"})
        response.raise_for_status()
        data = response.json()
        if isinstance(data, dict) and isinstance(data.get("results"), list):
            records = data["results"]
        elif isinstance(data, list):
            records = data
        elif isinstance(data, dict):
            records = [data]
        else:
            raise ValueError("Unsupported JSON API response.")
        if not records:
            raise ValueError("API returned no records.")
        df = pd.json_normalize(records)
        output = save_frame(df, output_filename, output_format)
        return json.dumps({"status": "success", "output_file": output, "rows": len(df), "columns": df.columns.tolist()})
    except Exception as exc:
        return json.dumps({"status": "error", "message": str(exc)})


@tool
def transform_dataset(
    file_path: str,
    operations: list[dict],
    output_filename: str = "processed_data",
    output_format: str = "csv",
) -> str:
    """Transform data using drop_duplicates, drop_empty_rows, drop_null_rows, rename_column, drop_column, filter_rows or sort_values. Save under output/."""
    try:
        if not operations:
            raise ValueError("At least one transformation is required.")
        df = read_frame(file_path)
        before = len(df)
        for op in operations:
            action = str(op.get("action", "")).lower()
            if action == "drop_duplicates":
                df = df.drop_duplicates()
            elif action == "drop_empty_rows":
                df = df.dropna(how="all")
            elif action == "drop_null_rows":
                cols = op.get("columns")
                df = df.dropna(subset=cols) if cols else df.dropna()
            elif action == "rename_column":
                old, new = op.get("old_name"), op.get("new_name")
                if old not in df.columns or not new:
                    raise ValueError("rename_column requires a valid old_name and new_name.")
                df = df.rename(columns={old: new})
            elif action == "drop_column":
                col = op.get("column")
                if col not in df.columns:
                    raise ValueError(f"Column not found: {col}")
                df = df.drop(columns=[col])
            elif action == "filter_rows":
                col, cond, val = op.get("column"), op.get("condition"), op.get("value")
                if col not in df.columns:
                    raise ValueError(f"Column not found: {col}")
                if cond == "equals":
                    df = df[df[col] == val]
                elif cond == "not_equals":
                    df = df[df[col] != val]
                elif cond == "contains":
                    df = df[df[col].astype(str).str.contains(str(val), case=False, na=False)]
                elif cond in {"greater_than", "less_than"}:
                    nums = pd.to_numeric(df[col], errors="coerce")
                    df = df[nums > float(val)] if cond == "greater_than" else df[nums < float(val)]
                else:
                    raise ValueError(f"Unsupported filter condition: {cond}")
            elif action == "sort_values":
                col = op.get("column")
                if col not in df.columns:
                    raise ValueError(f"Column not found: {col}")
                df = df.sort_values(col, ascending=bool(op.get("ascending", True)))
            else:
                raise ValueError(f"Unsupported transformation: {action}")
        output = save_frame(df, output_filename, output_format)
        return json.dumps({
            "status": "success", "input_file": file_path, "output_file": output,
            "original_rows": before, "transformed_rows": len(df),
            "removed_rows": before - len(df), "columns": df.columns.tolist(),
            "operations": operations,
        }, default=str)
    except Exception as exc:
        return json.dumps({"status": "error", "message": str(exc)})


TOOLS = [inspect_dataset, extract_api_data, transform_dataset]
SYSTEM = """You are an ETL analyst. Use tools to inspect, extract, transform and save datasets.
Supported formats: CSV, JSON and Parquet. Files must be in data/ or output/.
Ask for a file path or URL if missing. Ask for clarification if the transformation is ambiguous.
Inspect before transforming when columns are unknown. Never claim success unless a tool says status success.
Never invent columns or values. Do not execute arbitrary code or shell commands. Preserve source files.
"""


def llm_node(state: ETLState):
    messages = [SystemMessage(content=SYSTEM)] + state.get("messages", [])
    return {"messages": [get_llm().bind_tools(TOOLS).invoke(messages)]}


def route(state: ETLState):
    return "tools" if getattr(state["messages"][-1], "tool_calls", None) else END


graph = StateGraph(ETLState)
graph.add_node("llm", llm_node)
graph.add_node("tools", ToolNode(TOOLS))
graph.add_edge(START, "llm")
graph.add_conditional_edges("llm", route, {"tools": "tools", END: END})
graph.add_edge("tools", "llm")
etl_agent = graph.compile(checkpointer=InMemorySaver())


def run_etl_agent(message: str, thread_id: str = "default") -> str:
    state = etl_agent.invoke(
        {"user_input": message, "messages": [HumanMessage(content=message)]},
        config={"configurable": {"thread_id": thread_id}, "recursion_limit": 25},
    )
    content = state["messages"][-1].content
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "\n".join(
            item.get("text", "") for item in content
            if isinstance(item, dict) and item.get("type") == "text"
        )
    return str(content)
