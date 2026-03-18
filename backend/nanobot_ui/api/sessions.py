"""Sessions API routes with user authentication."""

from fastapi import APIRouter, HTTPException, Query, Depends
from typing import List, Optional
from pydantic import BaseModel

from ..services.nanobot_service import nanobot_service
from ..api.auth import get_current_user

router = APIRouter()


class SessionCreate(BaseModel):
    title: Optional[str] = None


class SessionUpdate(BaseModel):
    title: Optional[str] = None


class SessionInfo(BaseModel):
    key: str
    title: str
    message_count: int
    created_at: str
    updated_at: str


class SessionDetail(SessionInfo):
    messages: List[dict]


class SessionListResponse(BaseModel):
    total: int
    sessions: List[SessionInfo]


class BatchDeleteRequest(BaseModel):
    keys: List[str]


class BatchDeleteResponse(BaseModel):
    deleted: int


@router.post("", response_model=SessionInfo)
async def create_session(
    data: SessionCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a new session."""
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        session = await nanobot_service.create_session(data.title, current_user["id"])
        return session
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("", response_model=SessionListResponse)
async def get_sessions(
    search: Optional[str] = Query(None, description="Search by title"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: dict = Depends(get_current_user)
):
    """Get all sessions for current user with optional search and pagination."""
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        result = await nanobot_service.get_sessions(
            user_id=current_user["id"],
            search=search,
            limit=limit,
            offset=offset
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/recent", response_model=List[SessionInfo])
async def get_recent_sessions(
    limit: int = Query(10, ge=1, le=20),
    current_user: dict = Depends(get_current_user)
):
    """Get recent sessions for dropdown selector."""
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        sessions = await nanobot_service.get_recent_sessions(
            user_id=current_user["id"],
            limit=limit
        )
        return sessions
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{session_key}", response_model=SessionDetail)
async def get_session(
    session_key: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a single session with its messages."""
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        session = await nanobot_service.get_session(session_key, current_user["id"])
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        return session
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{session_key}", response_model=SessionInfo)
async def update_session(
    session_key: str,
    data: SessionUpdate,
    current_user: dict = Depends(get_current_user)
):
    """Update a session (e.g., rename)."""
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        session = await nanobot_service.update_session(
            session_key,
            current_user["id"],
            data.title
        )
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        return session
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{session_key}")
async def delete_session(
    session_key: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete a session."""
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        success = await nanobot_service.delete_session(session_key, current_user["id"])
        if not success:
            raise HTTPException(status_code=404, detail="Session not found")
        return {"success": True}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/batch", response_model=BatchDeleteResponse)
async def delete_sessions_batch(
    data: BatchDeleteRequest,
    current_user: dict = Depends(get_current_user)
):
    """Delete multiple sessions."""
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        deleted = await nanobot_service.delete_sessions_batch(
            data.keys,
            current_user["id"]
        )
        return {"deleted": deleted}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{session_key}/stop")
async def stop_session(
    session_key: str,
    current_user: dict = Depends(get_current_user)
):
    """Stop an active session (interrupt generation)."""
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        result = await nanobot_service.stop_session(session_key)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
