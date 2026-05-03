import json
import httpx
from app.config import settings


SYSTEM_PROMPT = """你是一个Linux服务器运维专家。根据提供的系统数据，给出专业的分析报告和修复建议。

分析规则：
1. 指标分析(scan_metrics)：分析CPU、内存、磁盘、进程等指标，识别性能瓶颈和异常
2. 安全分析(scan_security)：分析安全基线检查结果，识别安全隐患并给出加固建议
3. 日志分析(log_error)：分析错误日志，找出根因并给出解决方案

请严格按照以下JSON格式返回（不要包含markdown代码块标记）：
{
  "summary": "问题概述(50字内)",
  "root_cause": "根因分析",
  "suggestions": ["建议1", "建议2", "建议3"],
  "severity": "info/warning/critical"
}"""


async def analyze(context_type: str, context_data: str) -> dict:
    """调用通义API进行AI分析"""
    if not settings.dashscope_api_key:
        return {
            "summary": "AI分析暂不可用",
            "root_cause": "未配置 DASHSCOPE_API_KEY",
            "suggestions": ["请在 .env 文件中配置通义 API Key"],
            "severity": "info",
        }

    user_content = f"分析类型：{context_type}\n\n数据内容：\n{context_data}"

    payload = {
        "model": settings.ai_model,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_content},
        ],
        "temperature": 0.3,
        "max_tokens": 1024,
    }

    headers = {
        "Authorization": f"Bearer {settings.dashscope_api_key}",
        "Content-Type": "application/json",
    }

    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                f"{settings.ai_base_url}/chat/completions",
                json=payload,
                headers=headers,
            )
            resp.raise_for_status()
            data = resp.json()
            content = data["choices"][0]["message"]["content"].strip()

            content = content.removeprefix("```json").removeprefix("```").removesuffix("```").strip()

            result = json.loads(content)
            return {
                "summary": result.get("summary", "分析完成"),
                "root_cause": result.get("root_cause", ""),
                "suggestions": result.get("suggestions", []),
                "severity": result.get("severity", "info"),
            }
    except httpx.HTTPError as e:
        return {
            "summary": "AI请求失败",
            "root_cause": f"API请求异常: {str(e)[:200]}",
            "suggestions": ["请检查网络连接和API Key配置"],
            "severity": "info",
        }
    except (json.JSONDecodeError, KeyError) as e:
        return {
            "summary": "AI返回解析失败",
            "root_cause": f"解析异常: {str(e)[:200]}",
            "suggestions": ["请重试"],
            "severity": "info",
        }
