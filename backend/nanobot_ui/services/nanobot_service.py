"""Nanobot service - real interface to nanobot core."""

import json
import os
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any, Optional

# Try to import nanobot modules
try:
    from nanobot.config.loader import load_config, save_config, get_config_path
    from nanobot.config.schema import Config
    from nanobot.agent.loop import AgentLoop
    from nanobot.bus.queue import MessageBus
    from nanobot.providers.litellm_provider import LiteLLMProvider
    from nanobot.cron.service import CronService
    from nanobot.config.paths import get_cron_dir
    from nanobot import __version__ as nanobot_version
    NANOBOT_AVAILABLE = True
except ImportError:
    NANOBOT_AVAILABLE = False
    nanobot_version = "0.0.0"


class NanobotService:
    """Service wrapper for nanobot."""
    
    def __init__(self):
        self.config: Optional[Any] = None
        self.agent: Optional[Any] = None
        self.bus: Optional[Any] = None
        self.cron: Optional[Any] = None
        self._initialized = False
        self._config_path = Path.home() / ".nanobot" / "config.json"
        self._session_manager: Optional[Any] = None
        self._active_generations: dict[str, bool] = {}  # Track active generations for stop functionality
    
    async def initialize(self):
        """Initialize nanobot services."""
        if self._initialized:
            return
        
        if NANOBOT_AVAILABLE:
            # Use real nanobot
            self.config = load_config()
            self.bus = MessageBus()
            cron_store_path = get_cron_dir() / "jobs.json"
            self.cron = CronService(cron_store_path)
            await self.cron.start()
        else:
            # Fallback to mock
            self.config = self._load_mock_config()
        
        self._initialized = True
    
    async def close(self):
        """Cleanup resources."""
        if NANOBOT_AVAILABLE:
            if self.cron:
                self.cron.stop()
            if self.agent:
                await self.agent.close_mcp()
    
    def _load_mock_config(self) -> dict:
        """Load or create mock config."""
        if self._config_path.exists():
            return json.loads(self._config_path.read_text(encoding="utf-8"))
        return self._default_config()
    
    def _default_config(self) -> dict:
        """Create default config."""
        return {
            "agents": {
                "defaults": {
                    "workspace": "~/.nanobot/workspace",
                    "model": "anthropic/claude-opus-4-5",
                    "provider": "auto",
                    "temperature": 0.1,
                    "max_tokens": 8192,
                    "max_tool_iterations": 40,
                    "memory_window": 100,
                }
            },
            "providers": {},
            "channels": {
                "telegram": {"enabled": False},
                "discord": {"enabled": False},
                "feishu": {"enabled": False},
                "whatsapp": {"enabled": False},
                "slack": {"enabled": False},
                "email": {"enabled": False},
                "qq": {"enabled": False},
                "dingtalk": {"enabled": False},
            },
            "tools": {"mcp_servers": {}},
            "gateway": {
                "host": "0.0.0.0",
                "port": 18881,
                "heartbeat": {"enabled": True, "interval_s": 1800}
            }
        }
    
    def _ensure_agent(self):
        """Ensure agent is initialized."""
        if not NANOBOT_AVAILABLE:
            raise RuntimeError("Nanobot not installed. Please install nanobot first.")
        
        if self.agent is None:
            from nanobot.session.manager import SessionManager
            
            provider = self._create_provider()
            self._session_manager = SessionManager(self.config.workspace_path)
            
            self.agent = AgentLoop(
                bus=self.bus,
                provider=provider,
                workspace=self.config.workspace_path,
                model=self.config.agents.defaults.model,
                temperature=self.config.agents.defaults.temperature,
                max_tokens=self.config.agents.defaults.max_tokens,
                max_iterations=self.config.agents.defaults.max_tool_iterations,
                memory_window=self.config.agents.defaults.memory_window,
                brave_api_key=self.config.tools.web.search.api_key if hasattr(self.config.tools.web, 'search') else None,
                web_proxy=self.config.tools.web.proxy if hasattr(self.config.tools.web, 'proxy') else None,
                exec_config=self.config.tools.exec if hasattr(self.config.tools, 'exec') else None,
                cron_service=self.cron,
                restrict_to_workspace=self.config.tools.restrict_to_workspace if hasattr(self.config.tools, 'restrict_to_workspace') else True,
                session_manager=self._session_manager,
                mcp_servers=self.config.tools.mcp_servers if hasattr(self.config.tools, 'mcp_servers') else {},
                channels_config=self.config.channels,
            )
        return self.agent
    
    def _ensure_session_manager(self):
        """Ensure session manager is initialized."""
        if not NANOBOT_AVAILABLE:
            raise RuntimeError("Nanobot not installed.")
        if self._session_manager is None:
            from nanobot.session.manager import SessionManager
            self._session_manager = SessionManager(self.config.workspace_path)
        return self._session_manager
    
    def _create_provider(self):
        """Create LLM provider from config."""
        from nanobot.providers.registry import find_by_name
        
        model = self.config.agents.defaults.model
        provider_name = self.config.get_provider_name(model)
        p = self.config.get_provider(model)
        
        spec = find_by_name(provider_name) if provider_name else None
        
        if spec and spec.name == "custom":
            from nanobot.providers.custom_provider import CustomProvider
            return CustomProvider(
                api_key=p.api_key if p else "no-key",
                api_base=self.config.get_api_base(model) or "http://localhost:8000/v1",
                default_model=model,
            )
        
        return LiteLLMProvider(
            api_key=p.api_key if p else None,
            api_base=self.config.get_api_base(model),
            default_model=model,
            extra_headers=p.extra_headers if p else None,
            provider_name=provider_name,
        )
    
    async def chat(self, message: str, session_id: str = "web:default") -> str:
        """Send a chat message and get response."""
        if not NANOBOT_AVAILABLE:
            return f"⚠️ Nanobot 未安装\n\n请确保 nanobot 已正确安装:\npip install -e D:\\0xuxiaowei\\AI\\nanobot-hkuds\\nanobot-0.1.4.post4\n\n原始消息: {message}"
        
        try:
            agent = self._ensure_agent()
            response = await agent.process_direct(
                message,
                session_key=session_id,
                channel="web",
                chat_id="default",
            )
            return response
        except Exception as e:
            return f"❌ 调用 Nanobot Agent 失败:\n{str(e)}\n\n请检查:\n1. Nanobot 是否正确安装\n2. API Key 是否配置\n3. 模型名称是否正确"
    
    def get_config(self) -> dict:
        """Get current config as dict."""
        if NANOBOT_AVAILABLE:
            config_path = get_config_path()
            if config_path.exists():
                config = json.loads(config_path.read_text(encoding="utf-8"))
                # Convert api_key -> apiKey, api_base -> apiBase for frontend
                return self._convert_config_keys(config, to_camel=True)
        return self._load_mock_config()
    
    def _convert_config_keys(self, config: dict, to_camel: bool = True) -> dict:
        """Convert config keys between snake_case and camelCase."""
        if not config:
            return config
        
        # Mapping for providers
        snake_to_camel = {
            'api_key': 'apiKey',
            'api_base': 'apiBase',
            'extra_headers': 'extraHeaders',
        }
        camel_to_snake = {v: k for k, v in snake_to_camel.items()}
        
        mapping = camel_to_snake if to_camel else snake_to_camel
        
        if 'providers' in config and config['providers']:
            for provider_key, provider_config in config['providers'].items():
                if isinstance(provider_config, dict):
                    new_config = {}
                    for key, value in provider_config.items():
                        new_key = mapping.get(key, key)
                        new_config[new_key] = value
                    config['providers'][provider_key] = new_config
        
        return config
    
    def save_config(self, config_data: dict) -> None:
        """Save config to file."""
        # Convert apiKey -> api_key, apiBase -> api_base for nanobot core
        config_to_save = self._convert_config_keys(config_data, to_camel=False)
        
        if NANOBOT_AVAILABLE:
            config_path = get_config_path()
            config_path.parent.mkdir(parents=True, exist_ok=True)
            config_path.write_text(
                json.dumps(config_to_save, indent=2, ensure_ascii=False),
                encoding="utf-8"
            )
            # Reload config
            self.config = load_config()
        else:
            self._config_path.parent.mkdir(parents=True, exist_ok=True)
            self._config_path.write_text(
                json.dumps(config_to_save, indent=2, ensure_ascii=False),
                encoding="utf-8"
            )
            self.config = config_data
    
    def get_status(self) -> dict:
        """Get nanobot status."""
        if NANOBOT_AVAILABLE:
            from nanobot.providers.registry import PROVIDERS
            
            config_path = get_config_path()
            
            # Get provider status
            provider_status = []
            for spec in PROVIDERS:
                p = getattr(self.config.providers, spec.name, None)
                if p:
                    provider_status.append({
                        "name": spec.display_name or spec.name,
                        "configured": bool(p.api_key) or spec.is_oauth or spec.is_local,
                    })
            
            # Get channel status
            channel_status = [
                {"name": "Telegram", "enabled": self.config.channels.telegram.enabled},
                {"name": "Discord", "enabled": self.config.channels.discord.enabled},
                {"name": "Feishu", "enabled": self.config.channels.feishu.enabled},
                {"name": "WhatsApp", "enabled": self.config.channels.whatsapp.enabled},
                {"name": "Slack", "enabled": self.config.channels.slack.enabled},
                {"name": "Email", "enabled": self.config.channels.email.enabled},
                {"name": "QQ", "enabled": self.config.channels.qq.enabled},
                {"name": "DingTalk", "enabled": self.config.channels.dingtalk.enabled},
            ]
            
            return {
                "version": nanobot_version,
                "configPath": str(config_path),
                "workspace": str(self.config.workspace_path),
                "model": self.config.agents.defaults.model,
                "provider": self.config.agents.defaults.provider,
                "providers": provider_status,
                "channels": channel_status,
                "nanobot_available": True,
            }
        else:
            # Mock status
            return {
                "version": "0.0.0 (mock)",
                "configPath": str(self._config_path),
                "workspace": str(Path(self.config.get("agents", {}).get("defaults", {}).get("workspace", "~/.nanobot/workspace")).expanduser()),
                "model": self.config.get("agents", {}).get("defaults", {}).get("model", "unknown"),
                "provider": self.config.get("agents", {}).get("defaults", {}).get("provider", "auto"),
                "providers": [
                    {"name": "OpenRouter", "configured": False},
                    {"name": "Anthropic", "configured": False},
                    {"name": "OpenAI", "configured": False},
                ],
                "channels": [
                    {"name": "Telegram", "enabled": False},
                    {"name": "Discord", "enabled": False},
                    {"name": "Feishu", "enabled": False},
                ],
                "nanobot_available": False,
            }
    
    def get_cron_jobs(self) -> list:
        """Get all cron jobs."""
        if NANOBOT_AVAILABLE and self.cron:
            jobs = self.cron.list_jobs()
            return [
                {
                    "id": job.id,
                    "name": job.name,
                    "enabled": job.enabled,
                    "schedule": job.schedule,
                    "payload": job.payload,
                }
                for job in jobs
            ]
        return []
    
    def create_cron_job(self, job_data: dict) -> dict:
        """Create a new cron job."""
        if NANOBOT_AVAILABLE and self.cron:
            from nanobot.cron.types import CronSchedule, CronPayload
            
            schedule = CronSchedule(**job_data["schedule"])
            payload = CronPayload(**job_data["payload"])
            
            job = self.cron.add_job(
                name=job_data["name"],
                schedule=schedule,
                payload=payload,
                enabled=job_data.get("enabled", True),
            )
            
            return {
                "id": job.id,
                "name": job.name,
                "enabled": job.enabled,
                "schedule": job.schedule,
                "payload": job.payload,
            }
        return {**job_data, "id": "mock-id"}
    
    def update_cron_job(self, job_id: str, job_data: dict) -> dict:
        """Update a cron job."""
        if NANOBOT_AVAILABLE and self.cron:
            job = self.cron.get_job(job_id)
            if job:
                from nanobot.cron.types import CronSchedule, CronPayload
                
                if "schedule" in job_data:
                    job.schedule = CronSchedule(**job_data["schedule"])
                if "payload" in job_data:
                    job.payload = CronPayload(**job_data["payload"])
                if "enabled" in job_data:
                    job.enabled = job_data["enabled"]
                if "name" in job_data:
                    job.name = job_data["name"]
                
                self.cron._save_jobs()
                
                return {
                    "id": job.id,
                    "name": job.name,
                    "enabled": job.enabled,
                    "schedule": job.schedule,
                    "payload": job.payload,
                }
            raise ValueError(f"Job {job_id} not found")
        return job_data
    
    def delete_cron_job(self, job_id: str) -> None:
        """Delete a cron job."""
        if NANOBOT_AVAILABLE and self.cron:
            self.cron.remove_job(job_id)
    
    async def run_cron_job(self, job_id: str) -> None:
        """Trigger a cron job to run immediately."""
        if NANOBOT_AVAILABLE and self.cron:
            await self.cron.run_job_now(job_id)
    
    # ==================== Session Management ====================
    
    async def create_session(self, title: Optional[str] = None, user_id: Optional[str] = None) -> dict:
        """Create a new session."""
        session_key = f"web:{uuid.uuid4().hex[:12]}"
        
        if NANOBOT_AVAILABLE:
            session_manager = self._ensure_session_manager()
            session = session_manager.get_or_create(session_key)
            
            # Set title in metadata if provided
            if title:
                session.metadata["title"] = title
            else:
                session.metadata["title"] = "新对话"
            
            # Store user_id in metadata for isolation
            if user_id:
                session.metadata["user_id"] = user_id
            
            session_manager.save(session)
            
            return {
                "key": session_key,
                "title": session.metadata.get("title", "新对话"),
                "message_count": len(session.messages),
                "created_at": session.created_at.isoformat(),
                "updated_at": session.updated_at.isoformat(),
            }
        else:
            # Mock implementation
            return {
                "key": session_key,
                "title": title or "新对话",
                "message_count": 0,
                "created_at": datetime.now().isoformat(),
                "updated_at": datetime.now().isoformat(),
            }
    
    async def get_sessions(self, user_id: Optional[str] = None, search: Optional[str] = None, limit: int = 20, offset: int = 0) -> dict:
        """Get all sessions with optional search and pagination."""
        if NANOBOT_AVAILABLE:
            session_manager = self._ensure_session_manager()
            all_sessions = session_manager.list_sessions()
            
            # Convert to response format
            sessions = []
            for s in all_sessions:
                # Load session to get message count and metadata
                session = session_manager._load(s["key"])
                if session:
                    # Filter by user_id if provided
                    if user_id:
                        session_user_id = session.metadata.get("user_id")
                        # Skip sessions belonging to other users
                        # If session has no user_id, it's a legacy session - include it
                        if session_user_id and session_user_id != user_id:
                            continue
                    
                    title = session.metadata.get("title", s["key"])
                    # Filter by search if provided
                    if search and search.lower() not in title.lower():
                        continue
                    
                    sessions.append({
                        "key": s["key"],
                        "title": title,
                        "message_count": len(session.messages),
                        "created_at": s.get("created_at", ""),
                        "updated_at": s.get("updated_at", ""),
                    })
            
            total = len(sessions)
            # Apply pagination
            sessions = sessions[offset:offset + limit]
            
            return {"total": total, "sessions": sessions}
        else:
            # Mock implementation - return empty list
            return {"total": 0, "sessions": []}
    
    async def get_recent_sessions(self, user_id: Optional[str] = None, limit: int = 10) -> list:
        """Get recent sessions for dropdown selector."""
        result = await self.get_sessions(user_id=user_id, limit=limit)
        return result["sessions"]
    
    async def get_session(self, session_key: str, user_id: Optional[str] = None) -> Optional[dict]:
        """Get a single session with its messages."""
        if NANOBOT_AVAILABLE:
            session_manager = self._ensure_session_manager()
            session = session_manager._load(session_key)
            
            if not session:
                return None
            
            # Check user permission
            if user_id:
                session_user_id = session.metadata.get("user_id")
                if session_user_id and session_user_id != user_id:
                    return None  # Not authorized
            
            # Convert messages to response format
            messages = []
            for i, msg in enumerate(session.messages):
                messages.append({
                    "id": f"{session_key}_{i}",
                    "role": msg.get("role", ""),
                    "content": msg.get("content", ""),
                    "timestamp": msg.get("timestamp", ""),
                })
            
            return {
                "key": session_key,
                "title": session.metadata.get("title", "对话"),
                "message_count": len(session.messages),
                "created_at": session.created_at.isoformat(),
                "updated_at": session.updated_at.isoformat(),
                "messages": messages,
            }
        else:
            return None
    
    async def update_session(self, session_key: str, user_id: Optional[str] = None, title: Optional[str] = None) -> Optional[dict]:
        """Update a session (e.g., rename)."""
        if NANOBOT_AVAILABLE:
            session_manager = self._ensure_session_manager()
            session = session_manager._load(session_key)
            
            if not session:
                return None
            
            # Check user permission
            if user_id:
                session_user_id = session.metadata.get("user_id")
                if session_user_id and session_user_id != user_id:
                    return None  # Not authorized
            
            if title:
                session.metadata["title"] = title
                session_manager.save(session)
            
            return {
                "key": session_key,
                "title": session.metadata.get("title", "对话"),
                "message_count": len(session.messages),
                "created_at": session.created_at.isoformat(),
                "updated_at": session.updated_at.isoformat(),
            }
        else:
            return None
    
    async def delete_session(self, session_key: str, user_id: Optional[str] = None) -> bool:
        """Delete a session."""
        if NANOBOT_AVAILABLE:
            session_manager = self._ensure_session_manager()
            
            # Check user permission first
            if user_id:
                session = session_manager._load(session_key)
                if session:
                    session_user_id = session.metadata.get("user_id")
                    if session_user_id and session_user_id != user_id:
                        return False  # Not authorized
            
            session_path = session_manager._get_session_path(session_key)
            
            if session_path.exists():
                session_path.unlink()
                session_manager.invalidate(session_key)
                return True
            return False
        else:
            return True  # Mock success
    
    async def delete_sessions_batch(self, keys: list[str], user_id: Optional[str] = None) -> int:
        """Delete multiple sessions."""
        deleted = 0
        for key in keys:
            if await self.delete_session(key, user_id):
                deleted += 1
        return deleted
    
    async def stop_session(self, session_key: str) -> dict:
        """Stop an active session (interrupt generation)."""
        # Mark the session as stopped
        if session_key in self._active_generations:
            self._active_generations[session_key] = False
        
        return {"success": True, "message": "已停止生成"}
    
    async def chat(self, message: str, session_id: str = "web:default") -> str:
        """Send a chat message and get response."""
        if not NANOBOT_AVAILABLE:
            return f"⚠️ Nanobot 未安装\n\n请确保 nanobot 已正确安装:\npip install -e D:\\0xuxiaowei\\AI\\nanobot-hkuds\\nanobot-0.1.4.post4\n\n原始消息: {message}"
        
        try:
            # Mark session as active
            self._active_generations[session_id] = True
            
            agent = self._ensure_agent()
            
            # Check if stopped before processing
            if not self._active_generations.get(session_id, True):
                return "⏹️ 已停止生成"
            
            response = await agent.process_direct(
                message,
                session_key=session_id,
                channel="web",
                chat_id="default",
            )
            
            # Update session title if this is the first message
            session_manager = self._ensure_session_manager()
            session = session_manager._load(session_id)
            if session and len(session.messages) <= 2 and not session.metadata.get("title"):
                # Auto-generate title from first user message
                title = message[:20] + "..." if len(message) > 20 else message
                session.metadata["title"] = title
                session_manager.save(session)
            
            return response
        except Exception as e:
            return f"❌ 调用 Nanobot Agent 失败:\n{str(e)}\n\n请检查:\n1. Nanobot 是否正确安装\n2. API Key 是否配置\n3. 模型名称是否正确"
        finally:
            # Clean up
            self._active_generations.pop(session_id, None)


# Global service instance
nanobot_service = NanobotService()
