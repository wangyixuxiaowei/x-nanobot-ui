# Nanobot UI Backend

FastAPI backend for nanobot web UI.

## Installation

```bash
# Install dependencies
pip install -r requirements.txt

# Or install in development mode
pip install -e .
```

## Running

```bash
# Development mode with auto-reload
python -m nanobot_ui.main

# Or using uvicorn directly
uvicorn nanobot_ui.main:app --reload --port 18791
```

## API Endpoints

- `GET /api/health` - Health check
- `POST /api/chat` - Send chat message
- `GET /api/config` - Get configuration
- `POST /api/config` - Save configuration
- `GET /api/status` - Get nanobot status
- `GET /api/cron/jobs` - List cron jobs
- `POST /api/cron/jobs` - Create cron job
- `PUT /api/cron/jobs/{id}` - Update cron job
- `DELETE /api/cron/jobs/{id}` - Delete cron job
- `POST /api/cron/jobs/{id}/run` - Run cron job immediately

## Architecture

The backend acts as a bridge between the frontend and nanobot core:

1. **API Layer** (`api/`) - FastAPI routes
2. **Service Layer** (`services/`) - Business logic and nanobot integration
3. **Models** (`models/`) - Pydantic models for request/response

## Development

```bash
# Format code
black nanobot_ui

# Lint
ruff nanobot_ui

# Type check
mypy nanobot_ui
```
