import asyncio
from datetime import datetime, timezone, timedelta

tz = timezone(timedelta(hours=8))

from app.models import MetricItem
from app.services.ssh_manager import ssh_manager

METRICS_COMMANDS: dict[str, list[tuple[str, str, str]]] = {
    "cpu": [
        ("CPU负载", "uptime | awk -F'load average:' '{print $2}' | tr -d ' '", ""),
        ("CPU使用率", "top -bn1 | grep 'Cpu(s)' | awk '{print \"usr:\"$2\" sys:\"$4\" idle:\"$8}'", ""),
        ("CPU核心数", "nproc", ""),
    ],
    "memory": [
        ("内存总量", "free -h | awk '/^Mem:/{print $2}'", ""),
        ("已用内存", "free -h | awk '/^Mem:/{print $3}'", ""),
        ("可用内存", "free -h | awk '/^Mem:/{print $7}'", ""),
        ("Swap总量", "free -h | awk '/^Swap:/{print $2}'", ""),
        ("已用Swap", "free -h | awk '/^Swap:/{print $3}'", ""),
    ],
    "disk": [
        ("磁盘挂载点", "df -h --type=ext4 --type=xfs --type=btrfs 2>/dev/null | awk 'NR>1{print $6,$3,$4,$5}' || df -h / | awk 'NR>1{print $6,$3,$4,$5}'", ""),
        ("Inode使用", "df -i / | awk 'NR>1{print $5}'", ""),
    ],
    "system": [
        ("系统版本", "cat /etc/os-release | head -5", ""),
        ("内核版本", "uname -r", ""),
        ("运行时间", "uptime -p", ""),
        ("在线用户数", "who | wc -l", ""),
    ],
    "process": [
        ("进程总数", "ps aux | wc -l", ""),
        ("僵尸进程", "ps aux | awk '{if($8==\"Z\") print}' | wc -l", ""),
        ("CPU占用Top5", "ps aux --sort=-%cpu | head -6 | tail -5 | awk '{print $11,$3\"%\"}'", ""),
        ("内存占用Top5", "ps aux --sort=-%mem | head -6 | tail -5 | awk '{print $11,$4\"%\"}'  ", ""),
    ],
}

SECURITY_COMMANDS: list[dict] = [
    {"category": "SSH配置", "check_name": "PermitRootLogin", "cmd": "grep -E '^PermitRootLogin' /etc/ssh/sshd_config 2>/dev/null || echo '未配置'", "suggestion": "建议设置 PermitRootLogin no 并改用普通用户sudo"},
    {"category": "SSH配置", "check_name": "PasswordAuthentication", "cmd": "grep -E '^PasswordAuthentication' /etc/ssh/sshd_config 2>/dev/null || echo '未配置'", "suggestion": "建议禁用密码登录，使用密钥认证"},
    {"category": "SSH配置", "check_name": "默认端口", "cmd": "grep -E '^Port' /etc/ssh/sshd_config 2>/dev/null || echo '22'", "suggestion": "建议修改默认SSH端口"},
    {"category": "防火墙", "check_name": "UFW状态", "cmd": "ufw status 2>/dev/null || iptables -L -n 2>/dev/null | head -10 || echo '无法检查'", "suggestion": "确保防火墙已启用并配置合理规则"},
    {"category": "防火墙", "check_name": "开放端口", "cmd": "ss -tlnp 2>/dev/null | awk 'NR>1{print $4}' | awk -F: '{print $NF}' | sort -n | uniq | tr '\n' ' ' || echo '无法检查'", "suggestion": "仅对外开放必要的服务端口"},
    {"category": "账户安全", "check_name": "Sudo用户列表", "cmd": "grep -E '^sudo|^wheel' /etc/group 2>/dev/null | cut -d: -f4 | tr '\n' ' ' || echo '无法检查'", "suggestion": "定期审计sudo权限用户"},
    {"category": "账户安全", "check_name": "空密码账户", "cmd": "awk -F: '($2==\"\"||$2==\"!\"){print $1}' /etc/shadow 2>/dev/null | tr '\n' ' ' || echo '无权限检查'", "suggestion": "禁止空密码账户登录"},
    {"category": "账户安全", "check_name": "密码策略", "cmd": "grep -E '^PASS_MAX_DAYS|^PASS_MIN_DAYS|^PASS_WARN_AGE' /etc/login.defs 2>/dev/null | tr '\n' ';' || echo '无法检查'", "suggestion": "设置密码复杂度策略，90天强制更换"},
    {"category": "系统更新", "check_name": "安全更新状态", "cmd": "apt list --upgradable 2>/dev/null | grep -i security | wc -l || echo '0'", "suggestion": "定期安装安全更新，配置unattended-upgrades"},
    {"category": "登录审计", "check_name": "最近登录失败", "cmd": "lastb -n 5 2>/dev/null | awk '{print $1,$3,$4,$5,$6,$7}' | tr '\n' '|' || echo '无法检查'", "suggestion": "关注异常的登录失败记录，可配置fail2ban"},
    {"category": "系统加固", "check_name": "core dump限制", "cmd": "ulimit -c 2>/dev/null; cat /etc/security/limits.conf 2>/dev/null | grep core | grep -v '^#' | tr '\n' ';' || echo '未限制'", "suggestion": "建议限制core dump防止敏感信息泄露"},
    {"category": "系统加固", "check_name": "SYN Cookie", "cmd": "sysctl net.ipv4.tcp_syncookies 2>/dev/null || echo '无法检查'", "suggestion": "应启用SYN Cookie防御SYN Flood攻击"},
]


def _eval_metric_status(name: str, value: str) -> str:
    vl = value.lower()
    if "僵尸" in name:
        return "warning" if value.strip() != "0" else "normal"
    if "CPU使用率" in name or "CPU负载" in name:
        return "normal"
    if "Swap" in name and "总量" in name:
        return "normal"
    if "已用" in name and ("内存" in name or "Swap" in name):
        return "normal"
    if "Inode" in name:
        try:
            pct = int(value.replace("%", ""))
            return "warning" if pct > 90 else "normal"
        except ValueError:
            pass
    return "normal"


async def collect_metrics(session_id: str) -> dict:
    tasks_map: dict[str, list[asyncio.Task]] = {}
    for category, cmds in METRICS_COMMANDS.items():
        cat_tasks = []
        for name, cmd, _ in cmds:
            cat_tasks.append((name, cmd))
        tasks_map[category] = cat_tasks

    result = {"session_id": session_id, "timestamp": datetime.now(tz).isoformat(), "cpu": [], "memory": [], "disk": [], "system": [], "process": []}

    async def run_cmd(name: str, cmd: str) -> MetricItem:
        code, stdout, stderr = await ssh_manager.execute(session_id, cmd, timeout=10)
        val = stdout.strip() if code == 0 and stdout.strip() else (stderr.strip() or "N/A")
        return MetricItem(name=name, value=val, status=_eval_metric_status(name, val))

    for category, cat_cmds in tasks_map.items():
        coros = [run_cmd(name, cmd) for name, cmd in cat_cmds]
        items = await asyncio.gather(*coros, return_exceptions=True)
        result[category] = [
            it if isinstance(it, MetricItem) else MetricItem(name="错误", value=str(it), status="error")
            for it in items
        ]

    return result


async def collect_security(session_id: str) -> dict:
    result = {"session_id": session_id, "timestamp": datetime.now(tz).isoformat(), "checks": []}

    async def run_check(item: dict) -> dict:
        code, stdout, stderr = await ssh_manager.execute(session_id, item["cmd"], timeout=10)
        val = stdout.strip() if code == 0 and stdout.strip() else (stderr.strip() or "N/A")
        status = "normal"
        check = item["check_name"]
        if check == "UFW状态" and ("inactive" in val.lower() or "无法检查" in val):
            status = "warning"
        elif check == "空密码账户" and val and val != "无权限检查":
            status = "error"
        elif check == "默认端口" and "22" in val and "Port 22" in val:
            status = "warning"
        elif check == "最近登录失败" and val and val != "无法检查":
            status = "warning"

        return {
            "category": item["category"],
            "check_name": item["check_name"],
            "result": val[:200],
            "status": status,
            "suggestion": item["suggestion"],
        }

    coros = [run_check(item) for item in SECURITY_COMMANDS]
    checks = await asyncio.gather(*coros, return_exceptions=True)
    result["checks"] = [
        c if isinstance(c, dict) else {"category": "错误", "check_name": "异常", "result": str(c), "status": "error", "suggestion": ""}
        for c in checks
    ]
    return result
