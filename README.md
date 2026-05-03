# SmartOps — AI 巡检排错平台

[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript)](https://typescriptlang.org)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker)](https://docs.docker.com/compose/)

面向 Linux 服务器的智能运维巡检平台。输入服务器 IP 和 SSH 凭据后，自动完成系统指标采集、安全基线核查，并通过大模型（通义千问）给出修复建议。同时支持实时日志监控与 WebSocket 推送。

## 功能

| 模块 | 说明 |
|------|------|
| **SSH 连接管理** | 基于 asyncssh 异步连接池，支持并发多会话，连接状态实时反馈 |
| **系统指标采集** | CPU / 内存 / 磁盘 / 系统信息 / 进程，5 类共 15+ 项指标并发采集 |
| **安全基线核查** | SSH 配置 / 防火墙 / 账户安全 / 系统更新 / 登录审计 / 系统加固，12 项检查 |
| **实时日志监控** | journalctl -f 管道 + 正则分级过滤（CRITICAL/ERROR/WARN），WebSocket 推送 |
| **AI 智能分析** | 对接通义千问，结构化输出根因分析 + 修复建议，覆盖指标/安全/日志三种场景 |
| **交互控制** | 一键刷新扫描，日志启停，错误日志导出，随时断开会话 |

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React 18 + TypeScript + Vite + TailwindCSS + Zustand |
| 后端 | FastAPI (Python 3.12) + asyncssh + Pydantic |
| 通信 | RESTful API + WebSocket |
| AI | 阿里通义千问 (DashScope) + httpx |
| 缓存 | Redis 7 |
| 部署 | Docker Compose |

## 项目结构

```
smartops/
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app/
│       ├── main.py              # FastAPI 入口
│       ├── config.py            # pydantic-settings 配置
│       ├── models/              # Pydantic 数据模型
│       ├── api/                 # REST API 路由
│       │   ├── ssh.py           # SSH 连接/扫描接口
│       │   └── ai.py            # AI 分析/日志接口
│       ├── services/            # 业务逻辑层
│       │   ├── ssh_manager.py   # SSH 连接池管理
│       │   ├── scanner.py       # 指标采集 + 安全基线
│       │   ├── log_monitor.py   # 实时日志采集
│       │   └── ai_analyzer.py   # 通义 API 调用
│       ├── websocket/
│       │   └── log_ws.py        # WebSocket 广播
│       └── utils/
│           └── redis_client.py  # Redis 客户端
└── frontend/
    ├── Dockerfile
    ├── vite.config.ts
    ├── tailwind.config.js
    └── src/
        ├── main.tsx / App.tsx
        ├── types/index.ts       # 全局类型定义
        ├── api/client.ts        # API 客户端
        ├── stores/              # Zustand 状态管理
        ├── hooks/useWebSocket.ts
        └── components/          # React 组件
            ├── Layout.tsx
            ├── ServerForm.tsx
            ├── MetricsPanel.tsx
            ├── SecurityPanel.tsx
            ├── LogMonitor.tsx
            └── AiAnalysis.tsx
```

## 快速开始

### 1. 环境要求

- Docker & Docker Compose
- 通义千问 API Key（[DashScope](https://dashscope.aliyun.com) 获取）

### 2. 配置

```bash
cp backend/.env.example backend/.env
```

编辑 `backend/.env`：

```
DASHSCOPE_API_KEY=sk-your-api-key-here
```

### 3. 启动

```bash
docker compose up -d
```

### 4. 访问

| 服务 | 地址 |
|------|------|
| 前端 | http://localhost:3000 |
| API 文档 (Swagger) | http://localhost:8000/docs |
| 健康检查 | http://localhost:8000/api/health |

## API 概览

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/ssh/connect` | SSH 连接 |
| POST | `/api/ssh/disconnect` | 断开连接 |
| GET | `/api/ssh/metrics` | 系统指标快照 |
| GET | `/api/ssh/security` | 安全基线快照 |
| POST | `/api/ssh/refresh` | 刷新扫描 |
| POST | `/api/ai/analyze` | AI 分析 |
| POST | `/api/logs/start` | 启动日志监控 |
| POST | `/api/logs/stop` | 停止日志监控 |
| GET | `/api/logs/export` | 导出错误日志 |
| WS | `/ws/logs/{session_id}` | 实时日志流 |

## License

MIT
