import { useState, useEffect, useRef } from "react";
import { useConnectionStore } from "../stores/connectionStore";
import { useLogStore } from "../stores/logStore";
import { useLogWebSocket } from "../hooks/useWebSocket";

const LV_COLOR: Record<string, string> = {
  CRITICAL: "text-red-300",
  ERROR: "text-red-400",
  WARN: "text-amber-400",
  INFO: "text-slate-500",
};
const LV_BG: Record<string, string> = {
  CRITICAL: "bg-red-500/8 border-red-500/15 text-red-300",
  ERROR: "bg-red-500/8 border-red-500/15 text-red-400",
  WARN: "bg-amber-500/8 border-amber-500/15 text-amber-400",
  INFO: "bg-slate-500/8 border-slate-500/15 text-slate-500",
};
const LV_DOT: Record<string, string> = {
  CRITICAL: "bg-red-400 shadow-red-400/60",
  ERROR: "bg-red-400 shadow-red-400/40",
  WARN: "bg-amber-400 shadow-amber-400/40",
  INFO: "bg-slate-600",
};

export default function LogMonitor() {
  const sessionId = useConnectionStore((s) => s.sessionId);
  const connected = useConnectionStore((s) => s.connected);
  const { logs, monitorActive, connecting, startMonitor, stopMonitor, clearLogs, exportLogs, runAiAnalysis, analyzing } = useLogStore();
  const aiResult = useLogStore((s) => s.aiResult);
  const clearAiResult = useLogStore((s) => s.clearAiResult);

  useLogWebSocket(sessionId);

  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (monitorActive && logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs.length, monitorActive]);

  if (!connected) return null;

  const criticalCount = logs.filter((l) => l.level === "CRITICAL").length;
  const errorCount = logs.filter((l) => l.level === "ERROR").length;

  const handleToggle = async () => {
    if (!sessionId) return;
    if (monitorActive) await stopMonitor(sessionId);
    else await startMonitor(sessionId);
  };

  const handleClear = async () => {
    if (!sessionId) return;
    await clearLogs(sessionId);
    setSelectedIdx(null);
    clearAiResult();
  };

  const handleExport = async () => {
    if (!sessionId) return;
    await exportLogs(sessionId);
  };

  const handleSelectLog = (i: number) => {
    setSelectedIdx(i === selectedIdx ? null : i);
    clearAiResult();
  };

  const handleAnalyze = async () => {
    if (selectedIdx === null || !sessionId || !logs[selectedIdx]) return;
    clearAiResult();
    await runAiAnalysis(sessionId, logs[selectedIdx]);
  };

  return (
    <div className="glass-card overflow-hidden flex flex-col">
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-5 py-3 border-b border-white/5">
        <div className="w-7 h-7 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center">
          <svg className="w-3.5 h-3.5 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h3 className="text-sm font-semibold text-white">实时日志监控</h3>

        {/* 计数 */}
        {criticalCount > 0 && (
          <span className="px-1.5 py-0.5 text-[10px] bg-red-500/10 text-red-400 border border-red-500/20 rounded font-mono">{criticalCount} CRIT</span>
        )}
        {errorCount > 0 && (
          <span className="px-1.5 py-0.5 text-[10px] bg-red-500/10 text-red-400/80 border border-red-500/15 rounded font-mono">{errorCount} ERR</span>
        )}

        {monitorActive && (
          <span className="flex items-center gap-1 text-[10px] text-emerald-400 ml-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            LIVE
          </span>
        )}

        <div className="flex-1" />

        {/* 操作按钮 */}
        <button onClick={handleToggle} disabled={connecting} className={`px-3 py-1.5 text-[12px] rounded-lg font-medium transition-all duration-200 ${
          monitorActive
            ? "bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20"
            : "bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20"
        }`}>
          {connecting ? "启动中..." : monitorActive ? "暂停" : "启动监控"}
        </button>
        <button onClick={handleClear} className="btn-glass px-3 py-1.5 text-[12px]">清空</button>
        <button onClick={handleExport} className="btn-glass px-3 py-1.5 text-[12px]">导出日志</button>
      </div>

      {/* Terminal log area */}
      <div className="log-terminal flex-1 overflow-y-auto max-h-80 min-h-[180px] p-3">
        {logs.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <p className="text-slate-700 text-sm">
              {monitorActive ? "⏳ 等待错误日志..." : "点击「启动监控」开始实时收集"}
            </p>
          </div>
        )}
        {logs.map((entry, i) => (
          <div
            key={i}
            onClick={() => handleSelectLog(i)}
            className={`flex items-center gap-2.5 py-[3px] cursor-pointer transition-all duration-150 rounded px-2 ${
              selectedIdx === i ? "log-line selected" : "hover:bg-white/[0.03]"
            }`}
          >
            <span className="text-[10px] text-slate-700 w-14 shrink-0 font-mono">
              {new Date().toLocaleTimeString("zh-CN", { hour12: false })}
            </span>
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${LV_DOT[entry.level] || LV_DOT.INFO}`} />
            <span className={`text-[10px] font-semibold w-14 shrink-0 ${
              entry.level === "CRITICAL" ? "text-red-300" :
              entry.level === "ERROR" ? "text-red-400" :
              entry.level === "WARN" ? "text-amber-400" : "text-slate-600"
            }`}>
              {entry.level}
            </span>
            <span className="text-[10px] text-slate-600 w-14 shrink-0 truncate font-mono">
              {entry.source}
            </span>
            <span className={`text-[12px] flex-1 truncate ${LV_COLOR[entry.level] || "text-slate-400"}`}>
              {entry.message}
            </span>
          </div>
        ))}
        <div ref={logEndRef} />
      </div>

      {/* AI 分析栏 */}
      <div className="border-t border-white/5 px-5 py-2.5 flex items-center gap-3">
        <button
          onClick={handleAnalyze}
          disabled={selectedIdx === null || analyzing}
          className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] bg-purple-500/10 hover:bg-purple-500/20 disabled:opacity-25 text-purple-400 border border-purple-500/15 rounded-lg transition-all duration-200 disabled:cursor-not-allowed"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          {analyzing ? "分析中..." : "AI 分析此日志"}
        </button>
        {selectedIdx !== null && logs[selectedIdx] && (
          <span className="text-[11px] text-slate-600 truncate max-w-[400px]">
            已选: {logs[selectedIdx].message.slice(0, 80)}...
          </span>
        )}
      </div>

      {/* AI 结果 */}
      {aiResult && (
        <div className="border-t border-white/5 px-5 py-4 bg-purple-500/[0.03]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                <svg className="w-3 h-3 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
              </div>
              <span className="text-xs font-semibold text-purple-300">AI 分析结果</span>
            </div>
            <button onClick={clearAiResult} className="text-slate-600 hover:text-slate-400 transition-colors">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          <p className="text-[13px] text-slate-200 mb-2 font-medium">{aiResult.summary}</p>
          {aiResult.root_cause && <p className="text-[12px] text-slate-400 mb-2 leading-relaxed">{aiResult.root_cause}</p>}
          {aiResult.suggestions.length > 0 && (
            <div className="space-y-1">
              {aiResult.suggestions.map((s, i) => (
                <div key={i} className="text-[12px] text-indigo-400/80 flex gap-1.5">
                  <span className="text-slate-600">{i + 1}.</span>
                  {s}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
