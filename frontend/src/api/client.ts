import type {
  SSHConfig,
  SessionInfo,
  MetricsSnapshot,
  SecuritySnapshot,
  LogEntry,
  AIAnalysisResult,
} from "../types";

const BASE = "/api";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(err);
  }
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("text/plain")) {
    return (await res.text()) as unknown as T;
  }
  return res.json();
}

export const api = {
  connect: (config: SSHConfig) =>
    request<SessionInfo>("/ssh/connect", {
      method: "POST",
      body: JSON.stringify(config),
    }),

  disconnect: (sessionId: string) =>
    request<{ success: boolean; message: string }>(
      `/ssh/disconnect?session_id=${sessionId}`,
      { method: "POST" }
    ),

  sessionStatus: (sessionId: string) =>
    request<SessionInfo>(`/ssh/status?session_id=${sessionId}`),

  getMetrics: (sessionId: string) =>
    request<MetricsSnapshot>(`/ssh/metrics?session_id=${sessionId}`),

  getSecurity: (sessionId: string) =>
    request<SecuritySnapshot>(`/ssh/security?session_id=${sessionId}`),

  refreshScan: (sessionId: string) =>
    request<{ metrics: MetricsSnapshot; security: SecuritySnapshot }>(
      `/ssh/refresh?session_id=${sessionId}`,
      { method: "POST" }
    ),

  aiAnalyze: (sessionId: string, contextType: string, contextData: string) =>
    request<AIAnalysisResult>("/ai/analyze", {
      method: "POST",
      body: JSON.stringify({
        session_id: sessionId,
        context_type: contextType,
        context_data: contextData,
      }),
    }),

  startLogMonitor: (sessionId: string) =>
    request<{ success: boolean; message: string }>(
      `/logs/start?session_id=${sessionId}`,
      { method: "POST" }
    ),

  stopLogMonitor: (sessionId: string) =>
    request<{ success: boolean; message: string }>(
      `/logs/stop?session_id=${sessionId}`,
      { method: "POST" }
    ),

  getLogBuffer: (sessionId: string) =>
    request<{ logs: LogEntry[] }>(`/logs/buffer?session_id=${sessionId}`),

  clearLogs: (sessionId: string) =>
    request<{ success: boolean }>(`/logs/buffer?session_id=${sessionId}`, {
      method: "DELETE",
    }),

  exportLogs: (sessionId: string) =>
    request<string>(`/logs/export?session_id=${sessionId}`),
};
