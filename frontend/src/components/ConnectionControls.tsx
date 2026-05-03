import { useConnectionStore } from "../stores/connectionStore";
import { useScanStore } from "../stores/scanStore";

export default function ConnectionControls() {
  const sessionId = useConnectionStore((s) => s.sessionId);
  const connected = useConnectionStore((s) => s.connected);
  const { refreshAll, loading } = useScanStore();

  if (!connected || !sessionId) return null;

  return (
    <button
      onClick={() => refreshAll(sessionId)}
      disabled={loading}
      className="btn-glass px-3.5 py-1.5 flex items-center gap-1.5"
    >
      <svg className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
      </svg>
      {loading ? "刷新中..." : "刷新扫描"}
    </button>
  );
}
