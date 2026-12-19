export type ApiResult = {
  ok: boolean;
  data?: unknown;
  error?: string;
  status?: number;
};

export type FileItem = {
  filename?: string;
  name?: string;
  path?: string;
  folder?: string;
  size?: number;
  modified?: string;
  type?: string;
};

export type HistoryItem = {
  id?: string | number;
  created_at?: string;
  timestamp?: string;
  type?: string;
  agent?: string;
  status?: string;
  user_input?: string;
  question?: string;
  message?: string;
  result?: string;
};
