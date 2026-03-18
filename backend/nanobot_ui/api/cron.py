"""Cron API routes."""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Literal, Optional

from ..services.nanobot_service import nanobot_service

router = APIRouter()


class CronSchedule(BaseModel):
    kind: Literal["cron", "every", "at"]
    expr: Optional[str] = None
    everyMs: Optional[int] = None
    at: Optional[str] = None
    tz: Optional[str] = None


class CronPayload(BaseModel):
    kind: Literal["systemEvent", "agentTurn"]
    message: str
    channel: Optional[str] = None
    to: Optional[str] = None


class CronJob(BaseModel):
    id: Optional[str] = None
    name: str
    enabled: bool = True
    schedule: CronSchedule
    payload: CronPayload


@router.get("/jobs")
async def get_jobs():
    """Get all cron jobs."""
    try:
        return nanobot_service.get_cron_jobs()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/jobs")
async def create_job(job: CronJob):
    """Create a new cron job."""
    try:
        return nanobot_service.create_cron_job(job.dict())
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/jobs/{job_id}")
async def update_job(job_id: str, job: CronJob):
    """Update a cron job."""
    try:
        return nanobot_service.update_cron_job(job_id, job.dict(exclude_unset=True))
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/jobs/{job_id}")
async def delete_job(job_id: str):
    """Delete a cron job."""
    try:
        nanobot_service.delete_cron_job(job_id)
        return {"status": "ok"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/jobs/{job_id}/run")
async def run_job(job_id: str):
    """Trigger a cron job to run immediately."""
    try:
        await nanobot_service.run_cron_job(job_id)
        return {"status": "ok"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
