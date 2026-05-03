import ServerForm from "./ServerForm";
import ConnectionControls from "./ConnectionControls";
import MetricsPanel from "./MetricsPanel";
import SecurityPanel from "./SecurityPanel";
import AiAnalysis from "./AiAnalysis";
import LogMonitor from "./LogMonitor";
import { useConnectionStore } from "../stores/connectionStore";

function StatsBar() {
  const connected = useConnectionStore((s) => s.connected);
  const host = useConnectionStore((s) => s.host);
  return (
    <div className="flex items-center gap-5 text-xs">
      <div className="flex items-center gap-2 text-slate-500">
        <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
        <span>v1.0.0</span>
      </div>
      {connected && (
        <div className="flex items-center gap-2 text-emerald-400">
          <span className="status-dot online" />
          <span className="font-mono">{host}</span>
        </div>
      )}
      <div className="flex-1" />
    </div>
  );
}

export default function Layout() {
  const connected = useConnectionStore((s) => s.connected);

  return (
    <div className="min-h-screen bg-[#080c14]">

      {/* Header */}
      <header className="relative z-10 border-b border-white/5 bg-[#0a0e17]/80 backdrop-blur-xl sticky top-0">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center gap-4">
          {/* Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">SmartOps</h1>
              <p className="text-[10px] text-slate-500 leading-tight">AI 巡检排错平台</p>
            </div>
          </div>

          <StatsBar />
          <ConnectionControls />
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 py-6 space-y-5">
        {/* 连接栏 */}
        <ServerForm />

        {connected && (
          <>
            {/* 指标 + 安全 双栏 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <MetricsPanel />
              <SecurityPanel />
            </div>

            {/* AI 分析 */}
            <AiAnalysis />

            {/* 实时日志 */}
            <LogMonitor />
          </>
        )}

        {/* 未连接占位 */}
        {!connected && (
          <div className="text-center py-20">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-indigo-500/10 to-cyan-400/10 border border-indigo-500/10 flex items-center justify-center">
              <svg className="w-10 h-10 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </div>
            <p className="text-slate-600 text-lg font-medium">连接服务器以开始巡检</p>
            <p className="text-slate-700 text-sm mt-1">输入目标服务器的 IP 和 SSH 凭据</p>
          </div>
        )}

        {/* Footer */}
        <footer className="text-center text-[11px] text-slate-700 py-6 border-t border-white/5">
          SmartOps AI 巡检排错平台 · smartops.xrzmblog.cn
        </footer>
      </main>
    </div>
  );
}
