import { create } from "zustand";
import type { SessionInfo, SSHConfig } from "../types";
import { api } from "../api/client";

interface ConnectionState {
  sessionId: string | null;
  connected: boolean;
  connecting: boolean;
  host: string;
  error: string | null;

  connect: (config: SSHConfig) => Promise<void>;
  disconnect: () => Promise<void>;
  checkStatus: () => Promise<void>;
  clearError: () => void;
}

export const useConnectionStore = create<ConnectionState>((set, get) => ({
  sessionId: null,
  connected: false,
  connecting: false,
  host: "",
  error: null,

  connect: async (config) => {
    set({ connecting: true, error: null, host: config.host });
    try {
      const result = await api.connect(config);
      set({
        sessionId: result.session_id,
        connected: true,
        connecting: false,
      });
    } catch (e: any) {
      set({
        connecting: false,
        connected: false,
        error: e.message || "连接失败",
      });
    }
  },

  disconnect: async () => {
    const { sessionId } = get();
    if (!sessionId) return;
    try {
      await api.disconnect(sessionId);
    } finally {
      set({ sessionId: null, connected: false, host: "", error: null });
    }
  },

  checkStatus: async () => {
    const { sessionId } = get();
    if (!sessionId) return;
    try {
      const status = await api.sessionStatus(sessionId);
      if (!status.connected) {
        set({ connected: false, sessionId: null, host: "" });
      } else {
        set({ connected: true });
      }
    } catch {
      set({ connected: false, sessionId: null, host: "" });
    }
  },

  clearError: () => set({ error: null }),
}));
