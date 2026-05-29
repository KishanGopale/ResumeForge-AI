import os
import uuid
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from pydantic import BaseModel
from app.database import get_db
from app.routers.auth_router import get_current_user
from app.routers.apikey_router import get_active_api_key
from app.services.jd_parser import parse_jd
from app.services.resume_parser import extract_text
import json

router = APIRouter()

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "uploads", "jd")


class JDTextRequest(BaseModel):
    rawText: str


@router.get("/jd")
def get_jds(user: dict = Depends(get_current_user)):
    db = get_db()
    c = db.cursor()
    c.execute("SELECT * FROM job_descriptions WHERE user_id = ? ORDER BY uploaded_at DESC", (user["user_id"],))
    rows = [dict(r) for r in c.fetchall()]
    db.close()
    return rows


@router.post("/jd/upload")
def upload_jd_text(req: JDTextRequest, user: dict = Depends(get_current_user)):
    db = get_db()
    c = db.cursor()

    # Try AI parsing
    api_key, provider = get_active_api_key(user["user_id"])
    job_title = None
    company = None
    try:
        parsed = parse_jd(req.rawText, api_key=api_key, provider=provider)
        job_title = parsed.get("job_title")
        company = parsed.get("company")
        required = json.dumps(parsed.get("required_skills", []))
        preferred = json.dumps(parsed.get("preferred_skills", []))
        keywords = json.dumps(parsed.get("keywords", []))
        responsibilities = json.dumps(parsed.get("key_responsibilities", []))
        exp_years = parsed.get("experience_years")
    except Exception:
        required = preferred = keywords = responsibilities = "[]"
        exp_years = None

    c.execute("""INSERT INTO job_descriptions
        (user_id, job_title, company, raw_text, required_skills, preferred_skills, keywords, key_responsibilities, experience_years)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
              (user["user_id"], job_title, company, req.rawText,
               required, preferred, keywords, responsibilities, exp_years))
    db.commit()
    jd_id = c.lastrowid

    c.execute("SELECT * FROM job_descriptions WHERE id = ?", (jd_id,))
    jd = dict(c.fetchone())
    db.close()
    return jd


@router.post("/jd/upload-file")
async def upload_jd_file(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    contents = await file.read()
    if len(contents) > 2 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File exceeds 2MB limit")

    # Extract text
    try:
        raw_text = extract_text(contents, file.filename)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not read file: {str(e)}")

    # Save file
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    filepath = os.path.join(UPLOAD_DIR, f"{uuid.uuid4()}_{file.filename}")
    with open(filepath, "wb") as f:
        f.write(contents)

    # Reuse text upload logic
    req = JDTextRequest(rawText=raw_text)
    return upload_jd_text(req, user)


class TitleUpdate(BaseModel):
    title: str


@router.put("/jd/{jd_id}/title")
def update_jd_title(jd_id: int, body: TitleUpdate, user: dict = Depends(get_current_user)):
    db = get_db()
    c = db.cursor()
    c.execute("UPDATE job_descriptions SET job_title = ? WHERE id = ? AND user_id = ?",
              (body.title, jd_id, user["user_id"]))
    db.commit()
    db.close()
    return {"status": "ok"}
