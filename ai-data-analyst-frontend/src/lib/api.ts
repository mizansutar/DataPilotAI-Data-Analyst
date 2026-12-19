
import type { FileItem, HistoryItem } from "./types";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

async function request<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  let response: Response;

  try {
    const isFormData = init.body instanceof FormData;

    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        ...(isFormData
          ? {}
          : { "Content-Type": "application/json" }),
        ...init.headers
      },
      cache: "no-store"
    });
  } catch {
    throw new Error(
      `Cannot reach backend at ${API_BASE}. Start FastAPI and check NEXT_PUBLIC_API_URL.`
    );
  }

  const raw = await response.text();

  let payload: any = raw;

  try {
    payload = raw ? JSON.parse(raw) : {};
  } catch {
    // Keep raw response if it is not JSON.
  }

  if (!response.ok) {
    let detail = "";

    if (Array.isArray(payload?.detail)) {
      detail = payload.detail
        .map((err: any) => {
          const location = Array.isArray(err.loc)
            ? err.loc.join(" → ")
            : "Request";

          return `${location}: ${err.msg || "Invalid value"}`;
        })
        .join("\n");
    } else if (typeof payload?.detail === "string") {
      detail = payload.detail;
    } else if (payload?.detail) {
      detail = JSON.stringify(payload.detail, null, 2);
    } else if (payload?.message) {
      detail = payload.message;
    } else {
      detail = typeof payload === "string"
        ? payload
        : JSON.stringify(payload, null, 2);
    }

    throw new Error(`API ${response.status}: ${detail}`);
  }

  return payload as T;
}

export const api = {
  baseUrl: API_BASE,

  health: () =>
    request<any>("/health"),

  chat: (message: string, threadId: string) =>
    request<any>("/api/chat", {
      method: "POST",
      body: JSON.stringify({
        message,
        thread_id: threadId
      })
    }),

 sql: (message: string, threadId: string) =>
  request<any>("/api/sql/query", {
    method: "POST",
    body: JSON.stringify({
      message: message,
      thread_id: threadId
    })
  }),

etl: (message: string, threadId: string) =>
  request<any>("/api/etl/run", {
    method: "POST",
    body: JSON.stringify({
      message: message,
      thread_id: threadId
    })
  }),

  files: () =>
    request<any>("/api/files"),

  history: () =>
    request<any>("/api/history"),

  upload: (file: File) => {
    const body = new FormData();
    body.append("file", file);

    return request<any>("/api/files/upload", {
      method: "POST",
      body
    });
  },

  downloadUrl: (filename: string, folder = "output") =>
    `${API_BASE}/api/files/download/${encodeURIComponent(filename)}?folder=${encodeURIComponent(folder)}`
};

export function asArray<T>(value: any): T[] {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.files)) return value.files;
  if (Array.isArray(value?.history)) return value.history;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data)) return value.data;

  return [];
}

export function readable(value: unknown): string {
  if (typeof value === "string") return value;

  if (value == null) {
    return "No response content returned.";
  }

  return JSON.stringify(value, null, 2);
}
