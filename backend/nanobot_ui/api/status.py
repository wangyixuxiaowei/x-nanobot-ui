"""Status API routes."""

from fastapi import APIRouter, HTTPException

from ..services.nanobot_service import nanobot_service

router = APIRouter()


@router.get("")
async def get_status():
    """Get nanobot status."""
    try:
        return nanobot_service.get_status()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
