"""Skills API routes."""

import json
import os
import re
import shutil
from pathlib import Path
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from ..services.nanobot_service import nanobot_service

router = APIRouter()


class SkillInfo(BaseModel):
    name: str
    description: str
    source: str  # "builtin" or "workspace"
    available: bool
    always: bool
    requires: dict = {}
    path: str


class SkillContent(BaseModel):
    content: str


class SkillUpdate(BaseModel):
    always: bool | None = None
    content: str | None = None


def _get_workspace_skills_dir() -> Path:
    """Get workspace skills directory."""
    config = nanobot_service.get_config()
    workspace = config.get("agents", {}).get("defaults", {}).get("workspace", "~/.nanobot/workspace")
    workspace = os.path.expanduser(workspace)
    return Path(workspace) / "skills"


def _get_builtin_skills_dir() -> Path:
    """Get builtin skills directory."""
    # Assume nanobot is installed as a package
    import nanobot
    nanobot_path = Path(nanobot.__file__).parent
    return nanobot_path / "skills"


def _parse_frontmatter(content: str) -> tuple[dict, str]:
    """Parse YAML frontmatter from markdown content."""
    if content.startswith("---"):
        match = re.match(r"^---\n(.*?)\n---\n", content, re.DOTALL)
        if match:
            metadata = {}
            for line in match.group(1).split("\n"):
                if ":" in line:
                    key, value = line.split(":", 1)
                    key = key.strip()
                    value = value.strip().strip('"\'')
                    
                    # Handle nested requires
                    if key == "requires":
                        # Parse simple requires format: bins: [], env: []
                        if "bins" in value or "env" in value:
                            requires = {}
                            # Try to parse as dict
                            try:
                                requires = json.loads(value.replace("'", '"'))
                            except:
                                # Simple parsing
                                parts = value.strip("{}").split(",")
                                for part in parts:
                                    if ":" in part:
                                        k, v = part.split(":")
                                        requires[k.strip()] = [x.strip() for x in v.strip("[] ").split(",") if x.strip()]
                            metadata[key] = requires
                        else:
                            metadata[key] = value
                    else:
                        metadata[key] = value
            body = content[match.end():].strip()
            return metadata, body
    return {}, content


def _check_requirements(requires: dict) -> bool:
    """Check if skill requirements are met."""
    if not requires:
        return True
    
    bins = requires.get("bins", [])
    env_vars = requires.get("env", [])
    
    for b in bins:
        if not shutil.which(b):
            return False
    for env in env_vars:
        if not os.environ.get(env):
            return False
    return True


def _get_skill_metadata(content: str) -> dict:
    """Get skill metadata from content."""
    metadata, _ = _parse_frontmatter(content)
    return metadata


@router.get("", response_model=list[SkillInfo])
async def list_skills():
    """List all available skills."""
    skills = []
    workspace_skills_dir = _get_workspace_skills_dir()
    builtin_skills_dir = _get_builtin_skills_dir()
    
    # Collect all skills
    all_skills = {}  # name -> info
    
    # Workspace skills
    if workspace_skills_dir.exists():
        for skill_dir in workspace_skills_dir.iterdir():
            if skill_dir.is_dir():
                skill_file = skill_dir / "SKILL.md"
                if skill_file.exists():
                    content = skill_file.read_text(encoding="utf-8")
                    meta = _get_skill_metadata(content)
                    requires = meta.get("requires", {})
                    
                    all_skills[skill_dir.name] = {
                        "name": skill_dir.name,
                        "description": meta.get("description", skill_dir.name),
                        "source": "workspace",
                        "available": _check_requirements(requires),
                        "always": meta.get("always", False) in [True, "true", "True"],
                        "requires": requires,
                        "path": str(skill_file)
                    }
    
    # Builtin skills (don't override workspace)
    if builtin_skills_dir.exists():
        for skill_dir in builtin_skills_dir.iterdir():
            if skill_dir.is_dir() and skill_dir.name not in all_skills:
                skill_file = skill_dir / "SKILL.md"
                if skill_file.exists():
                    content = skill_file.read_text(encoding="utf-8")
                    meta = _get_skill_metadata(content)
                    requires = meta.get("requires", {})
                    
                    all_skills[skill_dir.name] = {
                        "name": skill_dir.name,
                        "description": meta.get("description", skill_dir.name),
                        "source": "builtin",
                        "available": _check_requirements(requires),
                        "always": meta.get("always", False) in [True, "true", "True"],
                        "requires": requires,
                        "path": str(skill_file)
                    }
    
    return [SkillInfo(**s) for s in all_skills.values()]


@router.get("/{skill_name}", response_model=dict)
async def get_skill(skill_name: str):
    """Get skill details and content."""
    workspace_skills_dir = _get_workspace_skills_dir()
    builtin_skills_dir = _get_builtin_skills_dir()
    
    # Check workspace first
    skill_file = workspace_skills_dir / skill_name / "SKILL.md"
    source = "workspace"
    
    if not skill_file.exists():
        # Check builtin
        skill_file = builtin_skills_dir / skill_name / "SKILL.md"
        source = "builtin"
        
        if not skill_file.exists():
            raise HTTPException(status_code=404, detail=f"Skill '{skill_name}' not found")
    
    content = skill_file.read_text(encoding="utf-8")
    metadata, body = _parse_frontmatter(content)
    requires = metadata.get("requires", {})
    
    return {
        "name": skill_name,
        "description": metadata.get("description", ""),
        "source": source,
        "available": _check_requirements(requires),
        "always": metadata.get("always", False) in [True, "true", "True"],
        "requires": requires,
        "content": body,
        "full_content": content,
        "path": str(skill_file)
    }


@router.put("/{skill_name}")
async def update_skill(skill_name: str, update: SkillUpdate):
    """Update skill metadata or content."""
    workspace_skills_dir = _get_workspace_skills_dir()
    
    # Only allow editing workspace skills
    skill_dir = workspace_skills_dir / skill_name
    skill_file = skill_dir / "SKILL.md"
    
    if not skill_file.exists():
        raise HTTPException(status_code=404, detail=f"Workspace skill '{skill_name}' not found. Only workspace skills can be edited.")
    
    # Read current content
    content = skill_file.read_text(encoding="utf-8")
    metadata, body = _parse_frontmatter(content)
    
    # Update metadata
    if update.always is not None:
        metadata["always"] = update.always
    
    if update.content is not None:
        body = update.content
    
    # Rebuild content
    requires_str = ""
    if metadata.get("requires"):
        requires_str = f"\nrequires:\n  bins: {json.dumps(metadata['requires'].get('bins', []))}\n  env: {json.dumps(metadata['requires'].get('env', []))}"
    
    new_content = f"""---
name: {skill_name}
description: {metadata.get('description', '')}
always: {str(metadata.get('always', False)).lower()}{requires_str}
---

{body}
"""
    
    skill_file.write_text(new_content, encoding="utf-8")
    
    return {"status": "ok", "message": f"Skill '{skill_name}' updated"}


class CreateSkillRequest(BaseModel):
    name: str
    description: str = ""
    always: bool = False

@router.post("")
async def create_skill(request: CreateSkillRequest):
    """Create a new workspace skill."""
    workspace_skills_dir = _get_workspace_skills_dir()
    name = request.name
    description = request.description
    always = request.always
    
    # Check if already exists
    if (workspace_skills_dir / name).exists():
        raise HTTPException(status_code=400, detail=f"Skill '{name}' already exists")
    
    # Create skill directory
    skill_dir = workspace_skills_dir / name
    skill_dir.mkdir(parents=True, exist_ok=True)
    
    # Create SKILL.md
    content = f"""---
name: {name}
description: {description}
always: {str(always).lower()}
requires:
  bins: []
  env: []
---

# {name} Skill

Describe what this skill does and how the agent can use it.

## Usage

Explain how to use this skill...

"""
    
    (skill_dir / "SKILL.md").write_text(content, encoding="utf-8")
    
    return {"status": "ok", "message": f"Skill '{name}' created", "path": str(skill_dir / "SKILL.md")}


@router.delete("/{skill_name}")
async def delete_skill(skill_name: str):
    """Delete a workspace skill."""
    workspace_skills_dir = _get_workspace_skills_dir()
    skill_dir = workspace_skills_dir / skill_name
    
    if not skill_dir.exists():
        raise HTTPException(status_code=404, detail=f"Workspace skill '{skill_name}' not found. Only workspace skills can be deleted.")
    
    # Delete the skill directory
    import shutil
    shutil.rmtree(skill_dir)
    
    return {"status": "ok", "message": f"Skill '{skill_name}' deleted"}