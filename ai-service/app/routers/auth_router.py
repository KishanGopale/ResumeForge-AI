import hashlib
import hmac
import json
import time
import base64
from fastapi import APIRouter, HTTPException, Depends, Header
from pydantic import BaseModel
from app.database import get_db

router = APIRouter()

SECRET = "resume-builder-secret-key-2024"


def hash_password(password: str) -> str:
    return hashlib.sha256((password + SECRET).encode()).hexdigest()


def create_token(user_id: int, email: str) -> str:
    payload = {"user_id": user_id, "email": email, "exp": int(time.time()) + 86400}
    data = base64.b64encode(json.dumps(payload).encode()).decode()
    sig = hmac.new(SECRET.encode(), data.encode(), hashlib.sha256).hexdigest()
    return f"{data}.{sig}"


def verify_token(token: str) -> dict:
    try:
        data, sig = token.rsplit(".", 1)
        expected = hmac.new(SECRET.encode(), data.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return None
        payload = json.loads(base64.b64decode(data))
        if payload.get("exp", 0) < time.time():
            return None
        return payload
    except Exception:
        return None


def get_current_user(authorization: str = Header(None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.split(" ", 1)[1]
    payload = verify_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return payload


class RegisterRequest(BaseModel):
    fullName: str
    email: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


@router.post("/auth/register")
def register(req: RegisterRequest):
    db = get_db()
    c = db.cursor()

    c.execute("SELECT id FROM users WHERE email = ?", (req.email,))
    if c.fetchone():
        db.close()
        raise HTTPException(status_code=400, detail="Email already registered")

    pw_hash = hash_password(req.password)
    c.execute("INSERT INTO users (email, password_hash, full_name) VALUES (?, ?, ?)",
              (req.email, pw_hash, req.fullName))
    db.commit()
    user_id = c.lastrowid

    # Create empty profile
    c.execute("INSERT INTO parsed_profiles (user_id) VALUES (?)", (user_id,))
    db.commit()
    db.close()

    token = create_token(user_id, req.email)
    return {
        "token": token,
        "user": {"id": user_id, "email": req.email, "fullName": req.fullName}
    }


@router.post("/auth/login")
def login(req: LoginRequest):
    db = get_db()
    c = db.cursor()
    c.execute("SELECT id, email, full_name, password_hash FROM users WHERE email = ?", (req.email,))
    user = c.fetchone()
    db.close()

    if not user or user["password_hash"] != hash_password(req.password):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_token(user["id"], user["email"])
    return {
        "token": token,
        "user": {"id": user["id"], "email": user["email"], "fullName": user["full_name"]}
    }
