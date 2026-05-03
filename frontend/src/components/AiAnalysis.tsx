import { useScanStore } from "../stores/scanStore";
import { useConnectionStore } from "../stores/connectionStore";

const SV_LABEL: Record<string, string> = { info: "信息", warning: "警告", critical: "严重" };
const SV_DOT: Record<string, string> = {
  info: "bg-blue-400",
  warning: "bg-amber-400",
  critical: "bg-red-400",
};

export default function AiAnalysis() {
  const sessionId = useConnectionStore((s) => s.sessionId);
  const connected = useConnectionStore((s) => s.connected);
  const { metrics, security, analyzing, aiResult, aiMode, runAiAnalysis, clearAiResult } =
    useScanStore();

  if (!connected) return null;

  return (
    <div className="glass-card p-5">
      <div className="flex items-center gap-2.5 mb-4">
        <div className="w-7 h-7 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
          <svg className="w-3.5 h-3.5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">AI 智能分析</h3>
          <p className="text-[10px] text-slate-600">通义千问</p>
        </div>
        {aiResult && !analyzing && (
          <button onClick={clearAiResult} className="ml-auto text-slate-600 hover:text-slate-400 transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        )}
      </div>

      {/* 触发按钮 */}
      <div className="flex gap-2.5 mb-4">
        <button
          onClick={() => runAiAnalysis(sessionId!, "metrics")}
          disabled={analyzing || !metrics}
          className="flex items-center gap-1.5 px-4 py-2 text-[13px] bg-blue-500/8 hover:bg-blue-500/15 disabled:opacity-25 text-blue-400 border border-blue-500/15 rounded-lg transition-all duration-200 disabled:cursor-not-allowed"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
          {aiMode === "metrics" && analyzing ? "分析中..." : "分析系统指标"}
        </button>
        <button
          onClick={() => runAiAnalysis(sessionId!, "security")}
          disabled={analyzing || !security}
          className="flex items-center gap-1.5 px-4 py-2 text-[13px] bg-amber-500/8 hover:bg-amber-500/15 disabled:opacity-25 text-amber-400 border border-amber-500/15 rounded-lg transition-all duration-200 disabled:cursor-not-allowed"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
          {aiMode === "security" && analyzing ? "分析中..." : "分析安全基线"}
        </button>
      </div>

      {/* 加载 */}
      {analyzing && (
        <div className="flex items-center gap-3 py-6 px-4">
          <div className="flex gap-1">
            <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: "0s" }} />
            <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: "0.15s" }} />
            <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: "0.3s" }} />
          </div>
          <span className="text-sm text-slate-500">AI 正在分析中...</span>
        </div>
      )}

      {/* 结果 */}
      {aiResult && !analyzing && (
        <div className="bg-white/[0.02] border border-white/5 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${SV_DOT[aiResult.severity] || SV_DOT.info}`} />
            <span className="text-sm font-semibold text-white">{aiResult.summary}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-slate-400 border border-white/5">{SV_LABEL[aiResult.severity] || aiResult.severity}</span>
          </div>

          {aiResult.root_cause && (
            <div className="bg-white/[0.02] rounded-lg p-3 border border-white/5">
              <span className="text-[10px] text-slate-600 uppercase tracking-wider">根因分析</span>
              <p className="text-[13px] text-slate-300 mt-1 leading-relaxed">{aiResult.root_cause}</p>
            </div>
          )}

          {aiResult.suggestions.length > 0 && (
            <div>
              <span className="text-[10px] text-slate-600 uppercase tracking-wider">修复建议</span>
              <div className="mt-1.5 space-y-1.5">
                {aiResult.suggestions.map((s, i) => (
                  <div key={i} className="flex gap-2 text-[13px] text-indigo-300/90">
                    <span className="w-5 h-5 rounded-md bg-indigo-500/10 border border-indigo-500/15 flex items-center justify-center text-[10px] text-indigo-400 shrink-0">{i + 1}</span>
                    <span className="leading-relaxed">{s}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {!aiResult && !analyzing && (
        <p className="text-slate-600 text-sm text-center py-6">执行扫描后点击按钮，AI 将给出专业分析建议</p>
      )}
    </div>
  );
}
