export interface SSHConfig {
  host: string;
  port: number;
  username: string;
  password: string;
}

export interface SessionInfo {
  session_id: string;
  host: string;
  port: number;
  username: string;
  connected: boolean;
  monitor_active: boolean;
}

export interface MetricItem {
  name: string;
  value: string;
  status: "normal" | "warning" | "error";
}

export interface MetricsSnapshot {
  session_id: string;
  timestamp: string;
  cpu: MetricItem[];
  memory: MetricItem[];
  disk: MetricItem[];
  system: MetricItem[];
  process: MetricItem[];
}

export interface SecurityCheckItem {
  category: string;
  check_name: string;
  result: string;
  status: "normal" | "warning" | "error";
  suggestion: string;
}

export interface SecuritySnapshot {
  session_id: string;
  timestamp: string;
  checks: SecurityCheckItem[];
}

export interface LogEntry {
  timestamp: string;
  level: string;
  source: string;
  message: string;
}

export interface AIAnalysisResult {
  analysis_id: string;
  summary: string;
  root_cause: string;
  suggestions: string[];
  severity: "info" | "warning" | "critical";
}

export type AnalysisMode = "metrics" | "security" | "log";
