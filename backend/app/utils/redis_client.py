import json
import logging
from typing import Any
import redis.asyncio as aioredis
from app.config import settings

logger = logging.getLogger(__name__)
_pool: aioredis.ConnectionPool | None = None
_available: bool = True


async def get_redis() -> aioredis.Redis | None:
    global _pool, _available
    if not _available:
        return None
    try:
        if _pool is None:
            _pool = aioredis.ConnectionPool.from_url(settings.redis_url, decode_responses=True)
        r = aioredis.Redis(connection_pool=_pool)
        await r.ping()
        return r
    except Exception:
        _available = False
        _pool = None
        return None


async def cache_set(key: str, value: Any, ttl: int = 3600) -> None:
    try:
        r = await get_redis()
        if r:
            await r.set(key, json.dumps(value, default=str), ex=ttl)
    except Exception as e:
        logger.debug(f"Redis cache_set failed: {e}")


async def cache_get(key: str) -> Any | None:
    try:
        r = await get_redis()
        if r:
            data = await r.get(key)
            return json.loads(data) if data else None
    except Exception as e:
        logger.debug(f"Redis cache_get failed: {e}")
    return None


async def cache_delete(key: str) -> None:
    try:
        r = await get_redis()
        if r:
            await r.delete(key)
    except Exception as e:
        logger.debug(f"Redis cache_delete failed: {e}")


async def cache_exists(key: str) -> bool:
    try:
        r = await get_redis()
        if r:
            return await r.exists(key) > 0
    except Exception:
        pass
    return False
