import { useState } from "react";
import { useConnectionStore } from "../stores/connectionStore";
import { useScanStore } from "../stores/scanStore";
import { useLogStore } from "../stores/logStore";
import type { SSHConfig } from "../types";
import toast from "react-hot-toast";

export default function ServerForm() {
  const { connect, disconnect, connecting, connected, host, error, clearError, sessionId } =
    useConnectionStore();
  const resetScan = useScanStore((s) => s.reset);
  const resetLog = useLogStore((s) => s.reset);

  const [form, setForm] = useState<SSHConfig>({
    host: "",
    port: 22,
    username: "root",
    password: "",
  });

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.host || !form.password) {
      toast.error("请填写服务器 IP 和密码");
      return;
    }
    clearError();
    await connect(form);
  };

  const handleDisconnect = async () => {
    if (!sessionId) return;
    await disconnect();
    resetScan();
    resetLog();
    toast.success("已断开连接");
  };

  return (
    <div className="glass-card p-5">
      {connected ? (
        /* 已连接状态 */
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
              <span className="status-dot online" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">{host}</div>
              <div className="text-[11px] text-emerald-400/80">已连接 · SSH 会话 {sessionId}</div>
            </div>
          </div>
          <button
            onClick={handleDisconnect}
            className="px-4 py-2 text-sm bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg transition-all duration-200 hover:border-red-500/30"
          >
            断开连接
          </button>
        </div>
      ) : (
        /* 未连接 — 输入表单 */
        <form onSubmit={handleConnect}>
          {error && (
            <div className="mb-4 px-4 py-2.5 bg-red-500/8 border border-red-500/15 rounded-lg text-red-400 text-sm flex items-start gap-2">
              <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              <span>{error}</span>
            </div>
          )}
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[160px]">
              <label className="block text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1.5">服务器 IP</label>
              <input
                type="text"
                value={form.host}
                onChange={(e) => setForm({ ...form, host: e.target.value })}
                placeholder="192.168.1.100"
                className="input-dark w-full px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="w-20">
              <label className="block text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1.5">端口</label>
              <input
                type="number"
                value={form.port}
                onChange={(e) => setForm({ ...form, port: +e.target.value })}
                className="input-dark w-full px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="w-28">
              <label className="block text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1.5">用户</label>
              <input
                type="text"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="input-dark w-full px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="flex-1 min-w-[140px]">
              <label className="block text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1.5">SSH 密码</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="input-dark w-full px-3.5 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={connecting}
              className="btn-primary px-6 py-2.5 text-sm flex items-center gap-2"
            >
              {connecting ? (
                <>
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                  连接中
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                  连接
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
