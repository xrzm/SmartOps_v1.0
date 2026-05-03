from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.services.ssh_manager import ssh_manager
import json

router = APIRouter()


class LogWebSocket:
    """管理WebSocket连接的简单广播器"""

    _connections: dict[str, list[WebSocket]] = {}

    @classmethod
    async def register(cls, session_id: str, ws: WebSocket):
        await ws.accept()
        cls._connections.setdefault(session_id, []).append(ws)

    @classmethod
    async def unregister(cls, session_id: str, ws: WebSocket):
        conns = cls._connections.get(session_id, [])
        if ws in conns:
            conns.remove(ws)
        if not conns:
            cls._connections.pop(session_id, None)

    @classmethod
    async def broadcast(cls, session_id: str, data: dict):
        conns = cls._connections.get(session_id, [])
        stale = []
        for ws in conns:
            try:
                await ws.send_text(json.dumps(data, default=str))
            except Exception:
                stale.append(ws)
        for ws in stale:
            await cls.unregister(session_id, ws)


@router.websocket("/ws/logs/{session_id}")
async def websocket_logs(ws: WebSocket, session_id: str):
    session = ssh_manager.get_session(session_id)
    if not session:
        await ws.close(code=4004, reason="会话不存在")
        return
    await LogWebSocket.register(session_id, ws)
    try:
        while True:
            data = await ws.receive_text()
            if data == "ping":
                await ws.send_text(json.dumps({"type": "pong"}))
    except WebSocketDisconnect:
        pass
    except Exception:
        pass
    finally:
        await LogWebSocket.unregister(session_id, ws)
