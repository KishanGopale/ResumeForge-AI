from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.database import get_db
from app.routers.auth_router import get_current_user

router = APIRouter()


class AddKeyRequest(BaseModel):
    keyName: str = "Default"
    apiKey: str
    provider: str = "gemini"


@router.get("/api-keys")
def get_keys(user: dict = Depends(get_current_user)):
    db = get_db()
    c = db.cursor()
    c.execute("SELECT id, key_name, provider, is_active, created_at, SUBSTR(api_key, 1, 8) || '...' as masked_key FROM api_keys WHERE user_id = ? ORDER BY created_at DESC",
              (user["user_id"],))
    rows = [dict(r) for r in c.fetchall()]
    db.close()
    return rows


@router.post("/api-keys")
def add_key(req: AddKeyRequest, user: dict = Depends(get_current_user)):
    if not req.apiKey or len(req.apiKey) < 10:
        raise HTTPException(status_code=400, detail="Invalid API key")

    db = get_db()
    c = db.cursor()
    # Deactivate other keys of same provider
    c.execute("UPDATE api_keys SET is_active = 0 WHERE user_id = ? AND provider = ?",
              (user["user_id"], req.provider))
    c.execute("INSERT INTO api_keys (user_id, key_name, api_key, provider, is_active) VALUES (?, ?, ?, ?, 1)",
              (user["user_id"], req.keyName, req.apiKey, req.provider))
    db.commit()
    key_id = c.lastrowid
    db.close()
    return {"id": key_id, "status": "ok", "message": "API key added and set as active"}


@router.delete("/api-keys/{key_id}")
def delete_key(key_id: int, user: dict = Depends(get_current_user)):
    db = get_db()
    c = db.cursor()
    c.execute("DELETE FROM api_keys WHERE id = ? AND user_id = ?", (key_id, user["user_id"]))
    db.commit()
    db.close()
    return {"status": "ok"}


@router.put("/api-keys/{key_id}/activate")
def activate_key(key_id: int, user: dict = Depends(get_current_user)):
    db = get_db()
    c = db.cursor()
    # Get provider of this key
    c.execute("SELECT provider FROM api_keys WHERE id = ? AND user_id = ?", (key_id, user["user_id"]))
    row = c.fetchone()
    if not row:
        db.close()
        raise HTTPException(status_code=404, detail="Key not found")
    # Deactivate others of same provider, activate this one
    c.execute("UPDATE api_keys SET is_active = 0 WHERE user_id = ? AND provider = ?",
              (user["user_id"], row["provider"]))
    c.execute("UPDATE api_keys SET is_active = 1 WHERE id = ?", (key_id,))
    db.commit()
    db.close()
    return {"status": "ok"}


def get_active_api_key(user_id: int) -> tuple:
    """Get the active API key + provider for a user. Returns (api_key, provider) or (None, None)."""
    db = get_db()
    c = db.cursor()
    c.execute("SELECT api_key, provider FROM api_keys WHERE user_id = ? AND is_active = 1 LIMIT 1", (user_id,))
    row = c.fetchone()
    db.close()
    if not row:
        return None, None
    return row["api_key"], row["provider"]
