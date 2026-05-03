import { useScanStore } from "../stores/scanStore";
import { useConnectionStore } from "../stores/connectionStore";
import { useEffect } from "react";
import type { MetricItem } from "../types";

const STATUS_STYLE: Record<string, string> = {
  normal: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  warning: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  error: "bg-red-500/10 text-red-400 border-red-500/20",
};
const STATUS_TEXT: Record<string, string> = { normal: "正常", warning: "注意", error: "异常" };

function MiniBar({ value }: { value: string }) {
  const pct = parseFloat(value.replace("%", ""));
  if (isNaN(pct)) return null;
  const color = pct > 90 ? "bg-red-500/60" : pct > 70 ? "bg-amber-500/60" : "bg-emerald-500/60";
  return (
    <div className="w-16 h-1.5 bg-white/5 rounded-full overflow-hidden ml-auto shrink-0">
      <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${Math.min(pct, 100)}%` }} />
    </div>
  );
}

function MetricRow({ item }: { item: MetricItem }) {
  return (
    <div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/[0.03] transition-colors group">
      <span className="text-[13px] text-slate-300 flex-1 min-w-0 truncate">{item.name}</span>
      <span className="text-[13px] font-mono text-slate-400 truncate max-w-[180px]" title={item.value}>
        {item.value}
      </span>
      <MiniBar value={item.value} />
      <span className={`text-[10px] px-1.5 py-0.5 rounded border whitespace-nowrap shrink-0 ${STATUS_STYLE[item.status] || STATUS_STYLE.normal}`}>
        {STATUS_TEXT[item.status] || item.status}
      </span>
    </div>
  );
}

function MetricSection({ title, icon, items }: { title: string; icon: string; items: MetricItem[] }) {
  if (!items.length) return null;
  return (
    <div>
      <div className="flex items-center gap-2 mb-1.5 px-1">
        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest">{icon} {title}</span>
        <div className="flex-1 h-px bg-white/5" />
      </div>
      <div className="space-y-0.5">
        {items.map((item, i) => (
          <MetricRow key={`${title}-${i}`} item={item} />
        ))}
      </div>
    </div>
  );
}

export default function MetricsPanel() {
  const sessionId = useConnectionStore((s) => s.sessionId);
  const connected = useConnectionStore((s) => s.connected);
  const { metrics, loading, fetchMetrics } = useScanStore();

  useEffect(() => {
    if (connected && sessionId && !metrics) fetchMetrics(sessionId);
  }, [connected, sessionId]);

  if (!connected) return null;

  return (
    <div className="glass-card p-5 flex flex-col">
      <div className="flex items-center gap-2.5 mb-4">
        <div className="w-7 h-7 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
          <svg className="w-3.5 h-3.5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">系统指标</h3>
          {metrics && <p className="text-[10px] text-slate-600">{new Date(metrics.timestamp).toLocaleTimeString("zh-CN")}</p>}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto max-h-[420px] space-y-4 pr-1">
        {loading && !metrics && (
          <div className="space-y-2 py-2">
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-8 w-full" />)}
          </div>
        )}

        {metrics && (
          <>
            <MetricSection title="CPU" icon="🔲" items={metrics.cpu} />
            <MetricSection title="内存" icon="🧠" items={metrics.memory} />
            <MetricSection title="磁盘" icon="💾" items={metrics.disk} />
            <MetricSection title="系统" icon="⚙️" items={metrics.system} />
            <MetricSection title="进程" icon="📋" items={metrics.process} />
          </>
        )}

        {!loading && !metrics && (
          <p className="text-slate-600 text-sm text-center py-10">点击「刷新扫描」获取系统指标</p>
        )}
      </div>
    </div>
  );
}
