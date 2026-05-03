import { create } from "zustand";
import type { MetricsSnapshot, SecuritySnapshot, AIAnalysisResult } from "../types";
import { api } from "../api/client";

interface ScanState {
  metrics: MetricsSnapshot | null;
  security: SecuritySnapshot | null;
  loading: boolean;
  error: string | null;

  // AI 分析
  analyzing: boolean;
  aiResult: AIAnalysisResult | null;
  aiMode: "metrics" | "security" | null;

  fetchMetrics: (sessionId: string) => Promise<void>;
  fetchSecurity: (sessionId: string) => Promise<void>;
  refreshAll: (sessionId: string) => Promise<void>;
  runAiAnalysis: (sessionId: string, mode: "metrics" | "security") => Promise<void>;
  clearAiResult: () => void;
  reset: () => void;
}

export const useScanStore = create<ScanState>((set, get) => ({
  metrics: null,
  security: null,
  loading: false,
  error: null,
  analyzing: false,
  aiResult: null,
  aiMode: null,

  fetchMetrics: async (sessionId) => {
    set({ loading: true, error: null });
    try {
      const data = await api.getMetrics(sessionId);
      set({ metrics: data, loading: false });
    } catch (e: any) {
      set({ loading: false, error: e.message });
    }
  },

  fetchSecurity: async (sessionId) => {
    set({ loading: true, error: null });
    try {
      const data = await api.getSecurity(sessionId);
      set({ security: data, loading: false });
    } catch (e: any) {
      set({ loading: false, error: e.message });
    }
  },

  refreshAll: async (sessionId) => {
    set({ loading: true, error: null });
    try {
      const data = await api.refreshScan(sessionId);
      set({ metrics: data.metrics, security: data.security, loading: false });
    } catch (e: any) {
      set({ loading: false, error: e.message });
    }
  },

  runAiAnalysis: async (sessionId, mode) => {
    const { metrics, security } = get();
    const contextData =
      mode === "metrics" ? JSON.stringify(metrics, null, 2) : JSON.stringify(security, null, 2);
    set({ analyzing: true, aiResult: null, aiMode: mode });
    try {
      const result = await api.aiAnalyze(sessionId, `scan_${mode}`, contextData);
      set({ analyzing: false, aiResult: result });
    } catch (e: any) {
      set({ analyzing: false, aiResult: { summary: e.message, root_cause: "", suggestions: [], severity: "info", analysis_id: "" } });
    }
  },

  clearAiResult: () => set({ aiResult: null, aiMode: null }),
  reset: () => set({ metrics: null, security: null, loading: false, error: null, aiResult: null, aiMode: null, analyzing: false }),
}));
