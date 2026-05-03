import asyncio
import re
from app.services.ssh_manager import ssh_manager

ERROR_PATTERNS = [
    (re.compile(r"error", re.IGNORECASE), "ERROR"),
    (re.compile(r"fail", re.IGNORECASE), "WARN"),
    (re.compile(r"critical", re.IGNORECASE), "CRITICAL"),
    (re.compile(r"panic", re.IGNORECASE), "CRITICAL"),
    (re.compile(r"segfault", re.IGNORECASE), "CRITICAL"),
    (re.compile(r"oom", re.IGNORECASE), "CRITICAL"),
    (re.compile(r"traceback", re.IGNORECASE), "ERROR"),
    (re.compile(r"refused", re.IGNORECASE), "ERROR"),
    (re.compile(r"timeout", re.IGNORECASE), "WARN"),
    (re.compile(r"denied", re.IGNORECASE), "WARN"),
    (re.compile(r"killed", re.IGNORECASE), "ERROR"),
    (re.compile(r"exception", re.IGNORECASE), "ERROR"),
]


def classify_log(line: str) -> tuple[str, str]:
    """返回 (日志级别, 来源)"""
    for pattern, level in ERROR_PATTERNS:
        if pattern.search(line):
            source = "syslog"
            if "kernel" in line.lower():
                source = "kernel"
            elif "sshd" in line.lower() or "ssh" in line.lower():
                source = "sshd"
            elif "nginx" in line.lower() or "apache" in line.lower():
                source = "web"
            elif "mysql" in line.lower() or "postgres" in line.lower():
                source = "database"
            elif "systemd" in line.lower():
                source = "systemd"
            return level, source
    return "", ""


async def start_log_monitor(session_id: str, on_log: callable) -> None:
    """启动日志监控，通过journalctl -f实时读取日志"""
    session = ssh_manager.get_session(session_id)
    if not session or not session.conn:
        return

    session.monitor_active = True
    cmd = "journalctl -f -p err..emerg --no-pager -n 0 2>/dev/null || tail -f /var/log/syslog 2>/dev/null"

    try:
        async with session.conn.create_process(cmd) as process:
            async for line in process.stdout:
                if not session.monitor_active:
                    break
                line = line.strip()
                if not line:
                    continue
                level, source = classify_log(line)
                if not level:
                    level, source = classify_log(line)
                entry = {
                    "timestamp": "",
                    "level": level or "WARN",
                    "source": source or "syslog",
                    "message": line[:500],
                }
                session.log_buffer.append(entry)
                if len(session.log_buffer) > 500:
                    session.log_buffer = session.log_buffer[-500:]
                await on_log(entry)
    except asyncio.CancelledError:
        pass
    except Exception:
        pass
    finally:
        session.monitor_active = False


def stop_log_monitor(session_id: str) -> bool:
    session = ssh_manager.get_session(session_id)
    if not session:
        return False
    session.monitor_active = False
    return True


def get_log_buffer(session_id: str) -> list[dict]:
    session = ssh_manager.get_session(session_id)
    if not session:
        return []
    return list(session.log_buffer)


def clear_log_buffer(session_id: str) -> None:
    session = ssh_manager.get_session(session_id)
    if session:
        session.log_buffer.clear()
