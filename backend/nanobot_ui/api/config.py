"""Config API routes."""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Any

from ..services.nanobot_service import nanobot_service

router = APIRouter()


class ConfigResponse(BaseModel):
    config: dict


@router.get("")
async def get_config():
    """Get current configuration."""
    try:
        return nanobot_service.get_config()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("")
async def save_config(config: dict):
    """Save configuration."""
    try:
        nanobot_service.save_config(config)
        return {"status": "ok"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
