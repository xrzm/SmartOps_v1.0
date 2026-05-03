import asyncio
import logging
import uuid
from dataclasses import dataclass, field
import asyncssh
from app.config import settings

logger = logging.getLogger(__name__)


@dataclass
class SSHSession:
    session_id: str
    host: str
    port: int
    username: str
    password: str
    conn: asyncssh.SSHClientConnection | None = None
    monitor_task: asyncio.Task | None = None
    monitor_active: bool = False
    log_buffer: list[dict] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "session_id": self.session_id,
            "host": self.host,
            "port": self.port,
            "username": self.username,
            "monitor_active": self.monitor_active,
        }


class SSHManager:
    def __init__(self):
        self._sessions: dict[str, SSHSession] = {}

    async def connect(self, host: str, port: int, username: str, password: str) -> SSHSession:
        session_id = str(uuid.uuid4())[:8]
        session = SSHSession(
            session_id=session_id,
            host=host,
            port=port,
            username=username,
            password=password,
        )
        try:
            session.conn = await asyncssh.connect(
                host=host,
                port=port,
                username=username,
                password=password,
                known_hosts=None,
                preferred_auth=("password", "keyboard-interactive", "publickey"),
                connect_timeout=settings.ssh_connect_timeout,
            )
        except asyncssh.PermissionDenied as e:
            raise PermissionError(f"认证失败，请检查用户名和密码是否正确: {e}")
        except asyncssh.ConnectionLost as e:
            raise ConnectionError(f"连接丢失，服务器可能已关闭连接: {e}")
        except asyncssh.Error as e:
            msg = str(e)
            if "Connection refused" in msg or "refused" in msg.lower():
                raise ConnectionError(f"连接被拒绝，请确认 {host}:{port} 的SSH服务已开启且端口正确")
            elif "timed out" in msg.lower() or "timeout" in msg.lower():
                raise ConnectionError(f"连接超时，请确认 {host}:{port} 网络可达且防火墙已放行")
            elif "name resolution" in msg.lower() or "getaddrinfo" in msg.lower():
                raise ConnectionError(f"无法解析主机名 {host}，请检查IP地址是否正确")
            elif "authentication" in msg.lower():
                raise PermissionError(f"认证失败: {msg}")
            raise ConnectionError(f"SSH连接失败: {msg}")
        except (OSError, asyncio.TimeoutError) as e:
            raise ConnectionError(f"连接超时或主机不可达 ({host}:{port})，请检查IP和端口是否正确")
        except Exception as e:
            raise ConnectionError(f"SSH连接失败: {e}")

        self._sessions[session_id] = session
        logger.info(f"SSH session {session_id} connected to {host}:{port}")
        return session

    async def disconnect(self, session_id: str) -> bool:
        session = self._sessions.get(session_id)
        if not session:
            return False
        if session.monitor_task:
            session.monitor_active = False
            session.monitor_task.cancel()
            try:
                await session.monitor_task
            except asyncio.CancelledError:
                pass
        if session.conn:
            session.conn.close()
            try:
                await asyncio.wait_for(session.conn.wait_closed(), timeout=3)
            except (asyncio.TimeoutError, Exception):
                pass
        del self._sessions[session_id]
        logger.info(f"SSH session {session_id} disconnected")
        return True

    def get_session(self, session_id: str) -> SSHSession | None:
        return self._sessions.get(session_id)

    async def execute(self, session_id: str, command: str, timeout: int = 15) -> tuple[int, str, str]:
        """返回 (exit_code, stdout, stderr)"""
        session = self._sessions.get(session_id)
        if not session or not session.conn:
            return -1, "", "会话不存在或已断开"
        try:
            result = await asyncio.wait_for(
                session.conn.run(command), timeout=timeout
            )
            stdout = result.stdout or ""
            stderr = result.stderr or ""
            if isinstance(stdout, bytes):
                stdout = stdout.decode("utf-8", errors="replace")
            if isinstance(stderr, bytes):
                stderr = stderr.decode("utf-8", errors="replace")
            return result.exit_status, stdout, stderr
        except asyncio.TimeoutError:
            return -1, "", f"命令执行超时 ({timeout}s)"
        except Exception as e:
            return -1, "", str(e)


ssh_manager = SSHManager()
