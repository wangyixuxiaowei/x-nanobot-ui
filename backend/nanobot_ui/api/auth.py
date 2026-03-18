"""Authentication API routes."""

from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, HTTPException, Depends, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from jose import JWTError, jwt
from passlib.context import CryptContext
import json
from pathlib import Path

router = APIRouter()
security = HTTPBearer()

# Password hashing - using pbkdf2_sha256 instead of bcrypt to avoid version issues
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")

# JWT settings
SECRET_KEY = "nanobot-ui-secret-key-change-in-production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_DAYS = 7

# User storage
USERS_FILE = Path.home() / ".nanobot" / "users.json"


class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=32, pattern=r"^[a-zA-Z0-9_]+$")
    password: str = Field(..., min_length=6)
    display_name: str = Field(..., min_length=1, max_length=50)


class UserLogin(BaseModel):
    username: str
    password: str


class UserResponse(BaseModel):
    id: str
    username: str
    display_name: str
    created_at: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class MessageResponse(BaseModel):
    message: str


def _load_users() -> dict:
    """Load users from file."""
    if USERS_FILE.exists():
        return json.loads(USERS_FILE.read_text(encoding="utf-8"))
    return {"users": []}


def _save_users(data: dict) -> None:
    """Save users to file."""
    USERS_FILE.parent.mkdir(parents=True, exist_ok=True)
    USERS_FILE.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")


def _get_user_by_username(username: str) -> Optional[dict]:
    """Get user by username."""
    data = _load_users()
    for user in data["users"]:
        if user["username"] == username:
            return user
    return None


def _get_user_by_id(user_id: str) -> Optional[dict]:
    """Get user by ID."""
    data = _load_users()
    for user in data["users"]:
        if user["id"] == user_id:
            return user
    return None


def _create_access_token(user_id: str) -> str:
    """Create JWT access token."""
    expire = datetime.utcnow() + timedelta(days=ACCESS_TOKEN_EXPIRE_DAYS)
    to_encode = {"sub": user_id, "exp": expire}
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def _verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password."""
    return pwd_context.verify(plain_password, hashed_password)


def _hash_password(password: str) -> str:
    """Hash password."""
    return pwd_context.hash(password)


async def get_current_user(authorization: Optional[str] = Header(None)) -> Optional[dict]:
    """Get current user from JWT token."""
    if not authorization:
        return None
    
    try:
        # Extract token from "Bearer <token>"
        token = authorization.split(" ")[1] if " " in authorization else authorization
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            return None
        return _get_user_by_id(user_id)
    except (JWTError, IndexError):
        return None


@router.post("/register", response_model=TokenResponse)
async def register(data: UserCreate):
    """Register a new user."""
    # Check if username exists
    if _get_user_by_username(data.username):
        raise HTTPException(status_code=400, detail="Username already exists")
    
    # Create user
    import uuid
    user = {
        "id": f"user_{uuid.uuid4().hex[:12]}",
        "username": data.username,
        "password_hash": _hash_password(data.password),
        "display_name": data.display_name,
        "created_at": datetime.utcnow().isoformat(),
        "last_login": datetime.utcnow().isoformat(),
        "is_active": True
    }
    
    # Save user
    data_store = _load_users()
    data_store["users"].append(user)
    _save_users(data_store)
    
    # Create token
    access_token = _create_access_token(user["id"])
    
    return TokenResponse(
        access_token=access_token,
        user=UserResponse(
            id=user["id"],
            username=user["username"],
            display_name=user["display_name"],
            created_at=user["created_at"]
        )
    )


@router.post("/login", response_model=TokenResponse)
async def login(data: UserLogin):
    """Login user."""
    # Find user
    user = _get_user_by_username(data.username)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid username or password")
    
    # Verify password
    if not _verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    
    # Check if active
    if not user.get("is_active", True):
        raise HTTPException(status_code=401, detail="Account is disabled")
    
    # Update last login
    user["last_login"] = datetime.utcnow().isoformat()
    _save_users(_load_users())
    
    # Create token
    access_token = _create_access_token(user["id"])
    
    return TokenResponse(
        access_token=access_token,
        user=UserResponse(
            id=user["id"],
            username=user["username"],
            display_name=user["display_name"],
            created_at=user["created_at"]
        )
    )


@router.post("/logout", response_model=MessageResponse)
async def logout():
    """Logout user (client-side token removal)."""
    return MessageResponse(message="Logged out successfully")


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    """Get current user info."""
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    return UserResponse(
        id=current_user["id"],
        username=current_user["username"],
        display_name=current_user["display_name"],
        created_at=current_user["created_at"]
    )
