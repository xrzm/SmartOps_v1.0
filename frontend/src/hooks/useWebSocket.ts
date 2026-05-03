import { useEffect, useRef, useCallback } from "react";
import { useLogStore } from "../stores/logStore";
import type { LogEntry } from "../types";

export function useLogWebSocket(sessionId: string | null) {
  const wsRef = useRef<WebSocket | null>(null);
  const addLog = useLogStore((s) => s.addLog);
  const monitorActive = useLogStore((s) => s.monitorActive);
  const pingRef = useRef<ReturnType<typeof setInterval>>();

  const connect = useCallback(() => {
    if (!sessionId) return;
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws/logs/${sessionId}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      pingRef.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) ws.send("ping");
      }, 30000);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as LogEntry & { type?: string };
        if (data.type === "pong") return;
        addLog(data);
      } catch {}
    };

    ws.onclose = () => {
      if (pingRef.current) clearInterval(pingRef.current);
      if (monitorActive && sessionId) {
        setTimeout(() => connect(), 3000);
      }
    };

    ws.onerror = () => {
      ws.close();
    };
  }, [sessionId, addLog, monitorActive]);

  useEffect(() => {
    if (sessionId && monitorActive) {
      connect();
    }
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      if (pingRef.current) clearInterval(pingRef.current);
    };
  }, [sessionId, monitorActive, connect]);
}
