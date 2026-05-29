import uuid
import json
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from app.database import get_db
from app.routers.auth_router import get_current_user
from app.services.rag_service import index_user_data, retrieve_relevant
from app.services.resume_generator import generate_resume_content, render_latex, compile_pdf
from app.routers.apikey_router import get_active_api_key

router = APIRouter()


class GenerateRequest(BaseModel):
    jobDescriptionId: int
    templateId: int


def fetch_profile(user_id: int) -> dict:
    db = get_db()
    c = db.cursor()

    c.execute("SELECT * FROM parsed_profiles WHERE user_id = ? ORDER BY id DESC LIMIT 1", (user_id,))
    profile = c.fetchone()
    if not profile:
        db.close()
        return {"summary": "", "skills": [], "experience": [], "education": [],
                "projects": [], "certifications": [], "publications": [],
                "awards": [], "languages": [], "volunteer_experience": []}

    pid = profile["id"]
    def safe(val):
        return val if val else ""

    result = {
        "summary": safe(profile["summary"]),
        "full_name": safe(profile["full_name"]),
        "email": safe(profile["email"]),
        "phone": safe(profile["phone"]),
        "linkedin": safe(profile["linkedin"]),
        "github": safe(profile["github"]),
        "portfolio": safe(profile["portfolio"]) if "portfolio" in profile.keys() else "",
        "location": safe(profile["location"]) if "location" in profile.keys() else "",
    }

    tables = {
        "skills": "profile_skills",
        "experience": "profile_experience",
        "education": "profile_education",
        "projects": "profile_projects",
        "certifications": "profile_certifications",
        "publications": "profile_publications",
        "awards": "profile_awards",
        "languages": "profile_languages",
        "volunteer_experience": "profile_volunteer",
    }

    for key, table in tables.items():
        c.execute(f"SELECT * FROM {table} WHERE profile_id = ?", (pid,))
        result[key] = [dict(row) for row in c.fetchall()]

    db.close()
    return result


@router.post("/generate")
def generate(req: GenerateRequest, user: dict = Depends(get_current_user)):
    user_id = user["user_id"]

    # Fetch data
    profile = fetch_profile(user_id)

    db = get_db()
    c = db.cursor()
    c.execute("SELECT * FROM job_descriptions WHERE id = ? AND user_id = ?", (req.jobDescriptionId, user_id))
    jd = c.fetchone()
    if not jd:
        db.close()
        return {"error": "Job description not found"}
    jd = dict(jd)

    c.execute("SELECT tex_file FROM templates WHERE id = ?", (req.templateId,))
    t = c.fetchone()
    template_name = t["tex_file"] if t else "minimal-ats.tex"

    # Get user's API key
    api_key, provider = get_active_api_key(user_id)
    if not api_key:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="No API key found. Add your API key (Gemini or Groq) in Settings before generating.")

    # Index user data in ChromaDB
    try:
        index_user_data(user_id, profile)
    except Exception:
        pass  # RAG indexing is optional

    # Generate content via LLM + RAG
    try:
        content = generate_resume_content(user_id, jd, profile, api_key=api_key, provider=provider)
    except RuntimeError as e:
        from fastapi import HTTPException
        raise HTTPException(status_code=429, detail=str(e))
    except Exception as e:
        from fastapi import HTTPException
        raise HTTPException(status_code=500, detail=f"Generation failed: {str(e)}")

    # Render LaTeX
    latex = render_latex(content, template_name)

    # Compile to PDF
    resume_id = str(uuid.uuid4())[:8]
    pdf_path = None
    try:
        pdf_path = compile_pdf(latex, user_id, resume_id)
    except Exception:
        pass  # PDF compilation needs pdflatex installed

    ats_score = content.get("ats_score", 0)

    # Save to DB
    c.execute("""INSERT INTO generated_resumes (user_id, job_description_id, template_id, content_json, pdf_path, ats_score)
                 VALUES (?, ?, ?, ?, ?, ?)""",
              (user_id, req.jobDescriptionId, req.templateId,
               json.dumps(content), pdf_path, ats_score))
    db.commit()
    gen_id = c.lastrowid
    db.close()

    return {
        "id": gen_id,
        "pdf_path": pdf_path,
        "content": content,
        "ats_score": ats_score,
    }


@router.get("/generate/history")
def history(user: dict = Depends(get_current_user)):
    db = get_db()
    c = db.cursor()
    c.execute("""SELECT gr.*, t.name as templateName, jd.job_title as jobTitle
                 FROM generated_resumes gr
                 LEFT JOIN templates t ON gr.template_id = t.id
                 LEFT JOIN job_descriptions jd ON gr.job_description_id = jd.id
                 WHERE gr.user_id = ? ORDER BY gr.created_at DESC""", (user["user_id"],))
    rows = [dict(r) for r in c.fetchall()]
    db.close()
    return rows


@router.get("/generate/{gen_id}/content")
def get_content(gen_id: int, user: dict = Depends(get_current_user)):
    db = get_db()
    c = db.cursor()
    c.execute("SELECT * FROM generated_resumes WHERE id = ? AND user_id = ?", (gen_id, user["user_id"]))
    resume = c.fetchone()
    db.close()
    if not resume:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Resume not found")
    content = json.loads(resume["content_json"]) if resume["content_json"] else {}
    return {"id": resume["id"], "content": content, "ats_score": resume["ats_score"], "template_id": resume["template_id"]}


@router.put("/generate/{gen_id}/content")
def update_content(gen_id: int, body: dict, user: dict = Depends(get_current_user)):
    db = get_db()
    c = db.cursor()
    c.execute("SELECT id FROM generated_resumes WHERE id = ? AND user_id = ?", (gen_id, user["user_id"]))
    if not c.fetchone():
        db.close()
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Resume not found")
    c.execute("UPDATE generated_resumes SET content_json = ? WHERE id = ?", (json.dumps(body.get("content", {})), gen_id))
    db.commit()
    db.close()
    return {"status": "ok"}


@router.delete("/generate/{gen_id}")
def delete_generated(gen_id: int, user: dict = Depends(get_current_user)):
    db = get_db()
    c = db.cursor()
    c.execute("DELETE FROM generated_resumes WHERE id = ? AND user_id = ?", (gen_id, user["user_id"]))
    db.commit()
    db.close()
    return {"status": "ok"}


@router.get("/generate/{gen_id}/download")
def download(gen_id: int, user: dict = Depends(get_current_user)):
    from fastapi.responses import FileResponse
    db = get_db()
    c = db.cursor()
    c.execute("SELECT * FROM generated_resumes WHERE id = ? AND user_id = ?", (gen_id, user["user_id"]))
    resume = c.fetchone()
    db.close()

    if not resume or not resume["pdf_path"]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="PDF not available. Use browser Print to PDF instead.")

    return FileResponse(resume["pdf_path"], media_type="application/pdf",
                        filename=f"resume-{gen_id}.pdf")
