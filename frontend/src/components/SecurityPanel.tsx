import { useScanStore } from "../stores/scanStore";
import { useConnectionStore } from "../stores/connectionStore";
import { useEffect } from "react";
import type { SecurityCheckItem } from "../types";

const STATUS_CFG: Record<string, { label: string; dot: string; row: string }> = {
  normal:  { label: "合规",   dot: "bg-emerald-400 shadow-emerald-400/50", row: "border-l-emerald-500/40" },
  warning: { label: "待加固", dot: "bg-amber-400 shadow-amber-400/50",     row: "border-l-amber-500/40" },
  error:   { label: "风险",   dot: "bg-red-400 shadow-red-400/50",         row: "border-l-red-500/40" },
};

function CheckRow({ item }: { item: SecurityCheckItem }) {
  const cfg = STATUS_CFG[item.status] || STATUS_CFG.normal;
  return (
    <div className={`pl-3 py-2.5 rounded-r-lg border-l-2 ${cfg.row} bg-white/[0.02] hover:bg-white/[0.04] transition-colors`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
            <span className="text-[13px] font-medium text-slate-200">{item.check_name}</span>
          </div>
          <div className="text-[11px] font-mono text-slate-500 truncate ml-3.5" title={item.result}>
            {item.result}
          </div>
          {item.suggestion && (
            <div className="text-[11px] text-indigo-400/70 mt-1 ml-3.5">{item.suggestion}</div>
          )}
        </div>
        <span className={`text-[10px] px-1.5 py-0.5 rounded border whitespace-nowrap shrink-0 ${STATUS_CFG[item.status]?.dot.replace("bg-", "bg-").replace("shadow-", "")} bg-opacity-10 text-${STATUS_CFG[item.status]?.dot.includes("emerald") ? "emerald" : STATUS_CFG[item.status]?.dot.includes("amber") ? "amber" : "red"}-400 border-current/20`}>
          {cfg.label}
        </span>
      </div>
    </div>
  );
}

export default function SecurityPanel() {
  const sessionId = useConnectionStore((s) => s.sessionId);
  const connected = useConnectionStore((s) => s.connected);
  const { security, loading, fetchSecurity } = useScanStore();

  useEffect(() => {
    if (connected && sessionId && !security) fetchSecurity(sessionId);
  }, [connected, sessionId]);

  if (!connected) return null;

  const grouped: Record<string, SecurityCheckItem[]> = {};
  if (security) {
    for (const c of security.checks) {
      (grouped[c.category] ||= []).push(c);
    }
  }

  const totalChecks = security?.checks.length || 0;
  const riskCount = security?.checks.filter((c) => c.status === "error").length || 0;
  const warnCount = security?.checks.filter((c) => c.status === "warning").length || 0;

  return (
    <div className="glass-card p-5 flex flex-col">
      <div className="flex items-center gap-2.5 mb-4">
        <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
          <svg className="w-3.5 h-3.5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-white">安全基线</h3>
          {security && <p className="text-[10px] text-slate-600">{new Date(security.timestamp).toLocaleTimeString("zh-CN")}</p>}
        </div>
        {security && (
          <div className="flex items-center gap-2 text-[10px]">
            {riskCount > 0 && <span className="px-1.5 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/20">{riskCount} 风险</span>}
            {warnCount > 0 && <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">{warnCount} 待加固</span>}
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">{totalChecks - riskCount - warnCount} 合规</span>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto max-h-[420px] space-y-3 pr-1">
        {loading && !security && (
          <div className="space-y-3 py-2">
            {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-16 w-full" />)}
          </div>
        )}

        {security && Object.entries(grouped).map(([cat, checks]) => (
          <div key={cat}>
            <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 px-1">{cat}</h4>
            <div className="space-y-1">
              {checks.map((item, i) => (
                <CheckRow key={`${item.check_name}-${i}`} item={item} />
              ))}
            </div>
          </div>
        ))}

        {!loading && !security && (
          <p className="text-slate-600 text-sm text-center py-10">点击「刷新扫描」获取安全基线</p>
        )}
      </div>
    </div>
  );
}
