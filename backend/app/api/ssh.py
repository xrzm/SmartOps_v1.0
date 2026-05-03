from fastapi import APIRouter, HTTPException, Query
from app.models import SSHConnectionRequest, SSHConnectionResponse, MessageResponse
from app.services.ssh_manager import ssh_manager
from app.services.scanner import collect_metrics, collect_security
from app.utils.redis_client import cache_set, cache_delete

router = APIRouter(prefix="/api/ssh", tags=["SSH连接"])


@router.post("/connect", response_model=SSHConnectionResponse)
async def connect_server(req: SSHConnectionRequest):
    try:
        session = await ssh_manager.connect(
            host=req.host, port=req.port, username=req.username, password=req.password
        )
    except PermissionError as e:
        raise HTTPException(status_code=401, detail=str(e))
    except ConnectionError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"未知错误: {e}")

    await cache_set(f"session:{session.session_id}", session.to_dict(), ttl=1800)
    return SSHConnectionResponse(session_id=session.session_id, connected=True, message="连接成功")


@router.post("/disconnect", response_model=MessageResponse)
async def disconnect_server(session_id: str = Query(..., description="会话ID")):
    ok = await ssh_manager.disconnect(session_id)
    await cache_delete(f"session:{session_id}")
    if ok:
        return MessageResponse(success=True, message="已断开连接")
    return MessageResponse(success=False, message="会话不存在")


@router.get("/status")
async def session_status(session_id: str = Query(..., description="会话ID")):
    session = ssh_manager.get_session(session_id)
    if not session:
        return {"connected": False, "session_id": session_id}
    return {"connected": True, **session.to_dict()}


@router.get("/metrics")
async def get_metrics(session_id: str = Query(..., description="会话ID")):
    session = ssh_manager.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="会话不存在或已断开")
    data = await collect_metrics(session_id)
    await cache_set(f"scan:metrics:{session_id}", data, ttl=300)
    return data


@router.get("/security")
async def get_security(session_id: str = Query(..., description="会话ID")):
    session = ssh_manager.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="会话不存在或已断开")
    data = await collect_security(session_id)
    await cache_set(f"scan:security:{session_id}", data, ttl=300)
    return data


@router.post("/refresh")
async def refresh_scan(session_id: str = Query(..., description="会话ID")):
    session = ssh_manager.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="会话不存在或已断开")
    metrics_data = await collect_metrics(session_id)
    security_data = await collect_security(session_id)
    await cache_set(f"scan:metrics:{session_id}", metrics_data, ttl=300)
    await cache_set(f"scan:security:{session_id}", security_data, ttl=300)
    return {"metrics": metrics_data, "security": security_data}
