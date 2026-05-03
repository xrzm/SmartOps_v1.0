from pydantic import BaseModel, Field


class SSHConnectionRequest(BaseModel):
    session_id: str | None = None
    host: str = Field(..., min_length=1, description="服务器IP地址")
    port: int = Field(22, ge=1, le=65535)
    username: str = Field("root", min_length=1, description="SSH用户名")
    password: str = Field(..., min_length=1, description="SSH密码")


class SSHConnectionResponse(BaseModel):
    session_id: str
    connected: bool
    message: str


class MetricItem(BaseModel):
    name: str
    value: str
    status: str = "normal"


class MetricsSnapshot(BaseModel):
    session_id: str
    timestamp: str
    cpu: list[MetricItem]
    memory: list[MetricItem]
    disk: list[MetricItem]
    system: list[MetricItem]
    process: list[MetricItem]


class SecurityCheckItem(BaseModel):
    category: str
    check_name: str
    result: str
    status: str
    suggestion: str = ""


class SecuritySnapshot(BaseModel):
    session_id: str
    timestamp: str
    checks: list[SecurityCheckItem]


class LogEntry(BaseModel):
    timestamp: str
    level: str
    source: str
    message: str


class AIAnalysisRequest(BaseModel):
    session_id: str
    context_type: str = Field(..., description="scan_metrics / scan_security / log_error")
    context_data: str = Field(..., description="需要分析的JSON数据或日志内容")


class AIAnalysisResponse(BaseModel):
    analysis_id: str
    summary: str
    root_cause: str = ""
    suggestions: list[str] = []
    severity: str = "info"


class MessageResponse(BaseModel):
    success: bool
    message: str
