# Nanobot UI 启动脚本

## 项目结构

```
nanobot-ui/
├── frontend/          # Lit + TypeScript 前端
└── backend/           # Python FastAPI 后端
```

## 快速启动

### 1. 启动后端 (在 PowerShell 中)

```powershell
cd "/nanobot-ui/backend"
python -m nanobot_ui.main
```

后端将运行在: http://localhost:18791

### 2. 启动前端 (在另一个 PowerShell 窗口中)

```powershell
cd "/nanobot-ui/frontend"
npm run dev
```

前端将运行在: http://localhost:5173

## 功能特性

- 💬 **对话** - 与 Nanobot AI 助手聊天
- ⚙️ **配置** - 管理模型、提供商、频道、MCP
- ⏰ **定时任务** - 创建和管理 Cron 任务
- 📊 **状态** - 查看系统状态和配置概览

## 技术栈

- **前端**: Lit 3.x + TypeScript + Vite
- **后端**: Python + FastAPI
- **通信**: REST API + WebSocket

## 注意事项

1. 确保 Nanobot 已正确安装: `pip install -e /nanobot-0.1.4.post4`
2. 后端依赖: `pip install fastapi uvicorn pydantic websockets`
3. 首次启动前请确保 `~/.nanobot/config.json` 存在基本配置

## API 端点

- `GET /api/health` - 健康检查
- `POST /api/chat` - 对话
- `GET/POST /api/config` - 配置管理
- `GET /api/status` - 状态查询
- `GET/POST/PUT/DELETE /api/cron/jobs` - 定时任务管理
