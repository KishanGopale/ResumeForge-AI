import os
import uuid
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from app.database import get_db
from app.routers.auth_router import get_current_user
from app.routers.apikey_router import get_active_api_key
from app.services.resume_parser import parse_resume

router = APIRouter()

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "uploads")


@router.get("/resumes")
def get_resumes(user: dict = Depends(get_current_user)):
    db = get_db()
    c = db.cursor()
    c.execute("SELECT * FROM resumes WHERE user_id = ? ORDER BY uploaded_at DESC", (user["user_id"],))
    rows = [dict(r) for r in c.fetchall()]
    db.close()
    return rows


@router.post("/resumes/upload")
async def upload_resume(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ("pdf", "docx", "doc", "txt"):
        raise HTTPException(status_code=400, detail="Unsupported file type. Use PDF, DOCX, or TXT.")

    contents = await file.read()
    if len(contents) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File exceeds 5MB limit")

    # Save file
    user_dir = os.path.join(UPLOAD_DIR, str(user["user_id"]))
    os.makedirs(user_dir, exist_ok=True)
    filename = f"{uuid.uuid4()}_{file.filename}"
    filepath = os.path.join(user_dir, filename)
    with open(filepath, "wb") as f:
        f.write(contents)

    # Save to DB
    db = get_db()
    c = db.cursor()
    c.execute("INSERT INTO resumes (user_id, file_path, original_filename, file_type, file_size_bytes) VALUES (?, ?, ?, ?, ?)",
              (user["user_id"], filepath, file.filename, ext, len(contents)))
    db.commit()
    resume_id = c.lastrowid
    db.close()

    # Get user's API key for parsing
    api_key, provider = get_active_api_key(user["user_id"])

    # Parse resume via AI
    parsed = {}
    try:
        parsed = parse_resume(contents, file.filename, api_key=api_key, provider=provider)
        # Smart merge into profile
        _smart_merge_profile(user["user_id"], parsed)
        # Index into vector DB
        _index_to_vectordb(user["user_id"])
    except Exception as e:
        parsed = {"warning": f"AI parsing failed: {str(e)}"}

    return {
        "id": resume_id,
        "original_filename": file.filename,
        "file_type": ext,
        "file_size_bytes": len(contents),
        "parsed": parsed
    }


def _smart_merge_profile(user_id: int, parsed: dict):
    """Smart merge: fill empty personal fields, deduplicate skills/experience/education."""
    db = get_db()
    c = db.cursor()

    # Get or create profile
    c.execute("SELECT * FROM parsed_profiles WHERE user_id = ? ORDER BY id DESC LIMIT 1", (user_id,))
    profile = c.fetchone()
    if not profile:
        c.execute("INSERT INTO parsed_profiles (user_id) VALUES (?)", (user_id,))
        db.commit()
        c.execute("SELECT * FROM parsed_profiles WHERE user_id = ? ORDER BY id DESC LIMIT 1", (user_id,))
        profile = c.fetchone()

    profile_id = profile["id"]

    # === PERSONAL INFO: fill if empty. Summary: update if new is longer ===
    personal_map = {
        "name": "full_name", "email": "email", "phone": "phone",
        "linkedin": "linkedin", "github": "github"
    }
    updates = []
    values = []
    for src, dst in personal_map.items():
        new_val = parsed.get(src, "")
        if new_val and isinstance(new_val, str) and new_val.strip():
            current_val = profile[dst] if profile[dst] else ""
            if not current_val.strip():  # Only fill if empty
                updates.append(f"{dst} = ?")
                values.append(new_val.strip())

    # Summary: always update if new one is longer (better quality)
    new_summary = parsed.get("summary", "")
    current_summary = profile["summary"] if profile["summary"] else ""
    if new_summary and len(new_summary.strip()) > len(current_summary.strip()):
        updates.append("summary = ?")
        values.append(new_summary.strip())

    if updates:
        values.append(profile_id)
        c.execute(f"UPDATE parsed_profiles SET {', '.join(updates)}, updated_at = CURRENT_TIMESTAMP WHERE id = ?", values)

    # === SKILLS: deduplicate by skill_name (case-insensitive) ===
    c.execute("SELECT skill_name FROM profile_skills WHERE profile_id = ?", (profile_id,))
    existing_skills = {row["skill_name"].lower() for row in c.fetchall()}

    for skill in parsed.get("skills", []):
        if isinstance(skill, dict):
            name = skill.get("skill_name", "").strip()
            if name and name.lower() not in existing_skills:
                c.execute("INSERT INTO profile_skills (profile_id, skill_name, category, proficiency) VALUES (?, ?, ?, ?)",
                          (profile_id, name, skill.get("category", ""), skill.get("proficiency", "")))
                existing_skills.add(name.lower())

    # === EXPERIENCE: deduplicate by company+role (case-insensitive) ===
    c.execute("SELECT company, role FROM profile_experience WHERE profile_id = ?", (profile_id,))
    existing_exp = {(row["company"].lower(), row["role"].lower()) for row in c.fetchall()}

    for exp in parsed.get("experience", []):
        if isinstance(exp, dict) and exp.get("company"):
            key = (exp["company"].strip().lower(), exp.get("role", "").strip().lower())
            if key not in existing_exp:
                c.execute("INSERT INTO profile_experience (profile_id, company, role, location, start_date, end_date, description) VALUES (?, ?, ?, ?, ?, ?, ?)",
                          (profile_id, exp.get("company", ""), exp.get("role", ""), exp.get("location", ""),
                           exp.get("start_date", ""), exp.get("end_date", ""), exp.get("description", "")))
                existing_exp.add(key)

    # === EDUCATION: deduplicate by institution+degree ===
    c.execute("SELECT institution, degree FROM profile_education WHERE profile_id = ?", (profile_id,))
    existing_edu = {(row["institution"].lower(), (row["degree"] or "").lower()) for row in c.fetchall()}

    for edu in parsed.get("education", []):
        if isinstance(edu, dict) and edu.get("institution"):
            key = (edu["institution"].strip().lower(), edu.get("degree", "").strip().lower())
            if key not in existing_edu:
                c.execute("INSERT INTO profile_education (profile_id, institution, degree, field_of_study, start_year, end_year, gpa) VALUES (?, ?, ?, ?, ?, ?, ?)",
                          (profile_id, edu.get("institution", ""), edu.get("degree", ""), edu.get("field_of_study", ""),
                           edu.get("start_year"), edu.get("end_year"), edu.get("gpa", "")))
                existing_edu.add(key)

    # === PROJECTS: deduplicate by title ===
    c.execute("SELECT title FROM profile_projects WHERE profile_id = ?", (profile_id,))
    existing_proj = {row["title"].lower() for row in c.fetchall()}

    for proj in parsed.get("projects", []):
        if isinstance(proj, dict) and proj.get("title"):
            if proj["title"].strip().lower() not in existing_proj:
                c.execute("INSERT INTO profile_projects (profile_id, title, description, tech_stack, project_url) VALUES (?, ?, ?, ?, ?)",
                          (profile_id, proj.get("title", ""), proj.get("description", ""),
                           proj.get("tech_stack", ""), proj.get("project_url", "")))
                existing_proj.add(proj["title"].strip().lower())

    # === CERTIFICATIONS: deduplicate by name ===
    c.execute("SELECT name FROM profile_certifications WHERE profile_id = ?", (profile_id,))
    existing_cert = {row["name"].lower() for row in c.fetchall()}

    for cert in parsed.get("certifications", []):
        if isinstance(cert, dict) and cert.get("name"):
            if cert["name"].strip().lower() not in existing_cert:
                c.execute("INSERT INTO profile_certifications (profile_id, name, issuer) VALUES (?, ?, ?)",
                          (profile_id, cert.get("name", ""), cert.get("issuer", "")))

    db.commit()
    db.close()


def _index_to_vectordb(user_id: int):
    """Index all user profile data + raw resume texts into ChromaDB."""
    try:
        from app.routers.profile_router import get_or_create_profile, fetch_section
        from app.services.resume_parser import extract_text
        profile = get_or_create_profile(user_id)
        pid = profile["id"]

        profile_data = {
            "summary": profile.get("summary", ""),
            "skills": fetch_section("profile_skills", pid),
            "experience": fetch_section("profile_experience", pid),
            "education": fetch_section("profile_education", pid),
            "projects": fetch_section("profile_projects", pid),
            "certifications": fetch_section("profile_certifications", pid),
            "publications": fetch_section("profile_publications", pid),
            "awards": fetch_section("profile_awards", pid),
            "languages": fetch_section("profile_languages", pid),
            "volunteer_experience": fetch_section("profile_volunteer", pid),
        }

        # Also get raw text from all uploaded resumes
        raw_texts = []
        db = get_db()
        c = db.cursor()
        c.execute("SELECT file_path, original_filename FROM resumes WHERE user_id = ?", (user_id,))
        for row in c.fetchall():
            try:
                with open(row["file_path"], "rb") as f:
                    text = extract_text(f.read(), row["original_filename"])
                    if text and len(text.strip()) > 50:
                        raw_texts.append(text)
            except Exception:
                pass
        db.close()

        from app.services.rag_service import index_user_data
        index_user_data(user_id, profile_data, raw_resume_texts=raw_texts)
    except Exception as e:
        print(f"[VectorDB] Indexing failed: {e}")


@router.post("/resumes/reparse-all")
def reparse_all_resumes(user: dict = Depends(get_current_user)):
    """Re-parse ALL uploaded resumes and merge into profile."""
    api_key, provider = get_active_api_key(user["user_id"])
    if not api_key:
        raise HTTPException(status_code=400, detail="No API key. Add one in Settings first.")

    db = get_db()
    c = db.cursor()
    c.execute("SELECT id, file_path, original_filename FROM resumes WHERE user_id = ?", (user["user_id"],))
    resumes = c.fetchall()
    db.close()

    if not resumes:
        raise HTTPException(status_code=400, detail="No resumes uploaded yet.")

    results = []
    for resume in resumes:
        try:
            with open(resume["file_path"], "rb") as f:
                contents = f.read()
            parsed = parse_resume(contents, resume["original_filename"], api_key=api_key, provider=provider)
            _smart_merge_profile(user["user_id"], parsed)
            results.append({"file": resume["original_filename"], "status": "ok", "skills": len(parsed.get("skills", [])), "experience": len(parsed.get("experience", []))})
        except Exception as e:
            results.append({"file": resume["original_filename"], "status": "failed", "error": str(e)})

    _index_to_vectordb(user["user_id"])
    return {"status": "ok", "results": results}


@router.post("/resumes/{resume_id}/fill-profile")
def fill_profile_from_resume(resume_id: int, user: dict = Depends(get_current_user)):
    """Re-parse a specific resume and force-fill the profile."""
    db = get_db()
    c = db.cursor()
    c.execute("SELECT * FROM resumes WHERE id = ? AND user_id = ?", (resume_id, user["user_id"]))
    resume = c.fetchone()
    db.close()

    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    # Read the file
    try:
        with open(resume["file_path"], "rb") as f:
            contents = f.read()
    except Exception:
        raise HTTPException(status_code=400, detail="Resume file not found on disk")

    # Get API key
    api_key, provider = get_active_api_key(user["user_id"])
    if not api_key:
        raise HTTPException(status_code=400, detail="No API key. Add one in Settings first.")

    # Parse
    try:
        parsed = parse_resume(contents, resume["original_filename"], api_key=api_key, provider=provider)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Parsing failed: {str(e)}")

    # Force-fill: clear existing profile data and re-fill from this resume
    _force_fill_profile(user["user_id"], parsed)
    _index_to_vectordb(user["user_id"])

    return {"status": "ok", "parsed": parsed}


def _force_fill_profile(user_id: int, parsed: dict):
    """Force fill profile from parsed data — overwrites personal info, merges other sections."""
    db = get_db()
    c = db.cursor()

    c.execute("SELECT * FROM parsed_profiles WHERE user_id = ? ORDER BY id DESC LIMIT 1", (user_id,))
    profile = c.fetchone()
    if not profile:
        c.execute("INSERT INTO parsed_profiles (user_id) VALUES (?)", (user_id,))
        db.commit()
        c.execute("SELECT * FROM parsed_profiles WHERE user_id = ? ORDER BY id DESC LIMIT 1", (user_id,))
        profile = c.fetchone()

    profile_id = profile["id"]

    # Force update personal info (overwrite even if not empty)
    personal_map = {
        "name": "full_name", "email": "email", "phone": "phone",
        "linkedin": "linkedin", "github": "github", "summary": "summary"
    }
    updates = []
    values = []
    for src, dst in personal_map.items():
        new_val = parsed.get(src, "")
        if new_val and isinstance(new_val, str) and new_val.strip():
            updates.append(f"{dst} = ?")
            values.append(new_val.strip())

    if updates:
        values.append(profile_id)
        c.execute(f"UPDATE parsed_profiles SET {', '.join(updates)}, updated_at = CURRENT_TIMESTAMP WHERE id = ?", values)

    # Clear and re-add all sections from this resume
    for table in ["profile_skills", "profile_experience", "profile_education", "profile_projects", "profile_certifications"]:
        c.execute(f"DELETE FROM {table} WHERE profile_id = ?", (profile_id,))

    # Skills
    for skill in parsed.get("skills", []):
        if isinstance(skill, dict):
            name = skill.get("skill_name", "").strip()
            if name:
                c.execute("INSERT INTO profile_skills (profile_id, skill_name, category, proficiency) VALUES (?, ?, ?, ?)",
                          (profile_id, name, skill.get("category", ""), skill.get("proficiency", "")))

    # Experience
    for exp in parsed.get("experience", []):
        if isinstance(exp, dict) and exp.get("company"):
            c.execute("INSERT INTO profile_experience (profile_id, company, role, location, start_date, end_date, description) VALUES (?, ?, ?, ?, ?, ?, ?)",
                      (profile_id, exp.get("company", ""), exp.get("role", ""), exp.get("location", ""),
                       exp.get("start_date", ""), exp.get("end_date", ""), exp.get("description", "")))

    # Education
    for edu in parsed.get("education", []):
        if isinstance(edu, dict) and edu.get("institution"):
            c.execute("INSERT INTO profile_education (profile_id, institution, degree, field_of_study, start_year, end_year, gpa) VALUES (?, ?, ?, ?, ?, ?, ?)",
                      (profile_id, edu.get("institution", ""), edu.get("degree", ""), edu.get("field_of_study", ""),
                       edu.get("start_year"), edu.get("end_year"), edu.get("gpa", "")))

    # Projects
    for proj in parsed.get("projects", []):
        if isinstance(proj, dict) and proj.get("title"):
            c.execute("INSERT INTO profile_projects (profile_id, title, description, tech_stack, project_url) VALUES (?, ?, ?, ?, ?)",
                      (profile_id, proj.get("title", ""), proj.get("description", ""),
                       proj.get("tech_stack", ""), proj.get("project_url", "")))

    # Certifications
    for cert in parsed.get("certifications", []):
        if isinstance(cert, dict) and cert.get("name"):
            c.execute("INSERT INTO profile_certifications (profile_id, name, issuer) VALUES (?, ?, ?)",
                      (profile_id, cert.get("name", ""), cert.get("issuer", "")))

    db.commit()
    db.close()


@router.delete("/resumes/{resume_id}")
def delete_resume(resume_id: int, user: dict = Depends(get_current_user)):
    db = get_db()
    c = db.cursor()
    c.execute("SELECT * FROM resumes WHERE id = ? AND user_id = ?", (resume_id, user["user_id"]))
    resume = c.fetchone()
    if not resume:
        db.close()
        raise HTTPException(status_code=404, detail="Resume not found")

    try:
        os.remove(resume["file_path"])
    except OSError:
        pass

    c.execute("DELETE FROM resumes WHERE id = ?", (resume_id,))
    db.commit()
    db.close()
    return {"status": "ok"}
