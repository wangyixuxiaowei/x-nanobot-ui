"""Chat API routes."""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from ..services.nanobot_service import nanobot_service

router = APIRouter()


class ChatRequest(BaseModel):
    message: str
    session_id: str = "web:default"
    session_key: str = None


class ChatResponse(BaseModel):
    response: str


@router.post("", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """Send a chat message and get response."""
    try:
        # Use session_key if provided, otherwise fall back to session_id
        session_key = request.session_key or request.session_id
        response = await nanobot_service.chat(request.message, session_key)
        return ChatResponse(response=response)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
