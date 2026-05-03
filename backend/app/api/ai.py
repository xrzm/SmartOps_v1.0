from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import PlainTextResponse
from app.models import AIAnalysisRequest, AIAnalysisResponse
from app.services.ai_analyzer import analyze
from app.services.log_monitor import start_log_monitor, stop_log_monitor, get_log_buffer, clear_log_buffer
from app.services.ssh_manager import ssh_manager
from app.websocket.log_ws import LogWebSocket

router = APIRouter(tags=["AI分析与日志"])


@router.post("/api/ai/analyze", response_model=AIAnalysisResponse)
async def ai_analyze(req: AIAnalysisRequest):
    session = ssh_manager.get_session(req.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="会话不存在")
    result = await analyze(req.context_type, req.context_data)
    return AIAnalysisResponse(
        analysis_id="",
        summary=result["summary"],
        root_cause=result["root_cause"],
        suggestions=result["suggestions"],
        severity=result["severity"],
    )


@router.post("/api/logs/start")
async def start_logs(session_id: str = Query(..., description="会话ID")):
    session = ssh_manager.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="会话不存在")
    if session.monitor_active:
        return {"success": True, "message": "日志监控已在运行"}
    clear_log_buffer(session_id)

    async def ws_callback(entry):
        await LogWebSocket.broadcast(session_id, entry)

    import asyncio
    session.monitor_task = asyncio.create_task(start_log_monitor(session_id, ws_callback))
    return {"success": True, "message": "日志监控已启动"}


@router.post("/api/logs/stop")
async def stop_logs(session_id: str = Query(..., description="会话ID")):
    ok = stop_log_monitor(session_id)
    return {"success": ok, "message": "日志监控已停止" if ok else "会话不存在"}


@router.get("/api/logs/buffer")
async def get_logs_buffer(session_id: str = Query(..., description="会话ID")):
    return {"logs": get_log_buffer(session_id)}


@router.delete("/api/logs/buffer")
async def clear_logs(session_id: str = Query(..., description="会话ID")):
    clear_log_buffer(session_id)
    return {"success": True}


@router.get("/api/logs/export")
async def export_logs(session_id: str = Query(..., description="会话ID")):
    logs = get_log_buffer(session_id)
    lines = [f"[{e.get('timestamp','')}] [{e.get('level','')}] [{e.get('source','')}] {e.get('message','')}" for e in logs]
    return PlainTextResponse(content="\n".join(lines), headers={"Content-Disposition": "attachment; filename=error_logs.txt"})
