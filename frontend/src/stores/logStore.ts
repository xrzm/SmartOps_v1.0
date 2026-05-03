import { create } from "zustand";
import type { LogEntry, AIAnalysisResult } from "../types";
import { api } from "../api/client";

interface LogState {
  logs: LogEntry[];
  monitorActive: boolean;
  connecting: boolean;

  // AI 分析
  analyzing: boolean;
  aiResult: AIAnalysisResult | null;

  startMonitor: (sessionId: string) => Promise<void>;
  stopMonitor: (sessionId: string) => Promise<void>;
  addLog: (entry: LogEntry) => void;
  clearLogs: (sessionId: string) => Promise<void>;
  exportLogs: (sessionId: string) => Promise<void>;
  runAiAnalysis: (sessionId: string, logEntry: LogEntry) => Promise<void>;
  clearAiResult: () => void;
  reset: () => void;
}

export const useLogStore = create<LogState>((set, get) => ({
  logs: [],
  monitorActive: false,
  connecting: false,
  analyzing: false,
  aiResult: null,

  startMonitor: async (sessionId) => {
    set({ connecting: true });
    try {
      await api.startLogMonitor(sessionId);
      set({ monitorActive: true, connecting: false });
    } catch {
      set({ connecting: false });
    }
  },

  stopMonitor: async (sessionId) => {
    set({ monitorActive: false });
    try {
      await api.stopLogMonitor(sessionId);
    } catch {}
  },

  addLog: (entry) => {
    set((s) => ({ logs: [...s.logs.slice(-499), entry] }));
  },

  clearLogs: async (sessionId) => {
    try {
      await api.clearLogs(sessionId);
    } finally {
      set({ logs: [] });
    }
  },

  exportLogs: async (sessionId) => {
    try {
      const content = await api.exportLogs(sessionId);
      const blob = new Blob([content], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `error_logs_${new Date().toISOString().slice(0, 10)}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {}
  },

  runAiAnalysis: async (sessionId, logEntry) => {
    set({ analyzing: true, aiResult: null });
    try {
      const result = await api.aiAnalyze(sessionId, "log_error", JSON.stringify(logEntry));
      set({ analyzing: false, aiResult: result });
    } catch (e: any) {
      set({ analyzing: false, aiResult: { summary: e.message, root_cause: "", suggestions: [], severity: "info", analysis_id: "" } });
    }
  },

  clearAiResult: () => set({ aiResult: null }),
  reset: () => set({ logs: [], monitorActive: false, connecting: false, aiResult: null, analyzing: false }),
}));
