"""Main entry point for nanobot-ui backend."""

import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import uvicorn

from .api import chat, config, status, cron, tools, sessions, skills, auth
from .services.nanobot_service import nanobot_service


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager."""
    # Startup
    await nanobot_service.initialize()
    yield
    # Shutdown
    await nanobot_service.close()


app = FastAPI(
    title="Nanobot UI API",
    description="Web UI backend for nanobot",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(chat.router, prefix="/api/chat", tags=["chat"])
app.include_router(config.router, prefix="/api/config", tags=["config"])
app.include_router(status.router, prefix="/api/status", tags=["status"])
app.include_router(cron.router, prefix="/api/cron", tags=["cron"])
app.include_router(tools.router, prefix="/api/tools", tags=["tools"])
app.include_router(sessions.router, prefix="/api/sessions", tags=["sessions"])
app.include_router(skills.router, prefix="/api/skills", tags=["skills"])


@app.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "ok", "version": "0.1.0"}


# Static files (frontend build)
# This will be mounted after all API routes
# app.mount("/", StaticFiles(directory="../frontend/dist", html=True), name="static")


def main():
    """Run the server."""
    uvicorn.run(
        "nanobot_ui.main:app",
        host="0.0.0.0",
        port=18881,
        reload=True,
    )


if __name__ == "__main__":
    main()
