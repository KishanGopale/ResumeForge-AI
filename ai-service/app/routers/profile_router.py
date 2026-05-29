from fastapi import APIRouter, Depends, HTTPException, Body, Request
from app.database import get_db
from app.routers.auth_router import get_current_user

router = APIRouter()


def get_or_create_profile(user_id: int):
    db = get_db()
    c = db.cursor()
    c.execute("SELECT * FROM parsed_profiles WHERE user_id = ? ORDER BY id DESC LIMIT 1", (user_id,))
    profile = c.fetchone()
    if not profile:
        c.execute("INSERT INTO parsed_profiles (user_id) VALUES (?)", (user_id,))
        db.commit()
        c.execute("SELECT * FROM parsed_profiles WHERE user_id = ? ORDER BY id DESC LIMIT 1", (user_id,))
        profile = c.fetchone()
    db.close()
    return dict(profile)


def fetch_section(table: str, profile_id: int) -> list:
    db = get_db()
    c = db.cursor()
    c.execute(f"SELECT * FROM {table} WHERE profile_id = ?", (profile_id,))
    rows = [dict(r) for r in c.fetchall()]
    db.close()
    return rows


def _get_val(item: dict, *keys):
    """Get value from dict trying multiple key formats (camelCase and snake_case)."""
    for k in keys:
        if k in item and item[k] is not None:
            return item[k]
    return None


def replace_section(table: str, profile_id: int, items: list, field_map: list):
    """Replace section data. field_map is list of (db_column, *possible_json_keys)."""
    db = get_db()
    c = db.cursor()
    c.execute(f"DELETE FROM {table} WHERE profile_id = ?", (profile_id,))

    db_cols = [f[0] for f in field_map]
    cols = "profile_id, " + ", ".join(db_cols)
    placeholders = ", ".join(["?"] * (len(db_cols) + 1))

    for item in items:
        if not isinstance(item, dict):
            continue
        values = [profile_id]
        for field_def in field_map:
            db_col = field_def[0]
            json_keys = field_def[1:]
            values.append(_get_val(item, *json_keys, db_col))
        c.execute(f"INSERT INTO {table} ({cols}) VALUES ({placeholders})", values)

    db.commit()
    db.close()


@router.get("/profile")
def get_profile(user: dict = Depends(get_current_user)):
    profile = get_or_create_profile(user["user_id"])
    pid = profile["id"]

    return {
        "id": pid,
        "personalInfo": {
            "fullName": profile.get("full_name") or "",
            "email": profile.get("email") or "",
            "phone": profile.get("phone") or "",
            "linkedin": profile.get("linkedin") or "",
            "github": profile.get("github") or "",
            "portfolio": profile.get("portfolio") or "",
            "location": profile.get("location") or "",
        },
        "summary": profile.get("summary") or "",
        "skills": fetch_section("profile_skills", pid),
        "experience": fetch_section("profile_experience", pid),
        "education": fetch_section("profile_education", pid),
        "projects": fetch_section("profile_projects", pid),
        "certifications": fetch_section("profile_certifications", pid),
        "publications": fetch_section("profile_publications", pid),
        "awards": fetch_section("profile_awards", pid),
        "languages": fetch_section("profile_languages", pid),
        "volunteerExperience": fetch_section("profile_volunteer", pid),
    }


@router.put("/profile")
def update_summary(body: dict, user: dict = Depends(get_current_user)):
    profile = get_or_create_profile(user["user_id"])
    db = get_db()
    db.execute("UPDATE parsed_profiles SET summary = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
               (body.get("summary", ""), profile["id"]))
    db.commit()
    db.close()
    return {"status": "ok"}


@router.put("/profile/personal-info")
def update_personal_info(body: dict, user: dict = Depends(get_current_user)):
    profile = get_or_create_profile(user["user_id"])
    db = get_db()
    db.execute("""UPDATE parsed_profiles SET full_name=?, email=?, phone=?, linkedin=?, github=?, portfolio=?, location=?, updated_at=CURRENT_TIMESTAMP WHERE id=?""",
               (body.get("fullName"), body.get("email"), body.get("phone"),
                body.get("linkedin"), body.get("github"), body.get("portfolio"),
                body.get("location"), profile["id"]))
    db.commit()
    db.close()
    return {"status": "ok"}


@router.put("/profile/skills")
def update_skills(items: list = Body(...), user: dict = Depends(get_current_user)):
    profile = get_or_create_profile(user["user_id"])
    replace_section("profile_skills", profile["id"], items, [
        ("skill_name", "skillName", "skill_name"),
        ("category", "category"),
        ("proficiency", "proficiency"),
    ])
    return {"status": "ok"}


@router.put("/profile/experience")
def update_experience(items: list = Body(...), user: dict = Depends(get_current_user)):
    profile = get_or_create_profile(user["user_id"])
    # Validate required fields
    for i, item in enumerate(items):
        company = _get_val(item, "company")
        role = _get_val(item, "role")
        if not company or not str(company).strip():
            raise HTTPException(status_code=422, detail=f"Experience #{i+1}: Company is required")
        if not role or not str(role).strip():
            raise HTTPException(status_code=422, detail=f"Experience #{i+1}: Job Title/Role is required")

    replace_section("profile_experience", profile["id"], items, [
        ("company", "company"),
        ("role", "role"),
        ("location", "location"),
        ("start_date", "startDate", "start_date"),
        ("end_date", "endDate", "end_date"),
        ("is_current", "isCurrent", "is_current"),
        ("description", "description"),
    ])
    return {"status": "ok"}


@router.put("/profile/education")
def update_education(items: list = Body(...), user: dict = Depends(get_current_user)):
    profile = get_or_create_profile(user["user_id"])
    for i, item in enumerate(items):
        inst = _get_val(item, "institution")
        degree = _get_val(item, "degree")
        if not inst or not str(inst).strip():
            raise HTTPException(status_code=422, detail=f"Education #{i+1}: Institution is required")
        if not degree or not str(degree).strip():
            raise HTTPException(status_code=422, detail=f"Education #{i+1}: Degree is required")

    replace_section("profile_education", profile["id"], items, [
        ("institution", "institution"),
        ("degree", "degree"),
        ("field_of_study", "fieldOfStudy", "field_of_study"),
        ("start_year", "startYear", "start_year"),
        ("end_year", "endYear", "end_year"),
        ("gpa", "gpa"),
        ("coursework", "coursework"),
        ("description", "description"),
    ])
    return {"status": "ok"}


@router.put("/profile/projects")
def update_projects(items: list = Body(...), user: dict = Depends(get_current_user)):
    profile = get_or_create_profile(user["user_id"])
    for i, item in enumerate(items):
        title = _get_val(item, "title")
        if not title or not str(title).strip():
            raise HTTPException(status_code=422, detail=f"Project #{i+1}: Title is required")

    replace_section("profile_projects", profile["id"], items, [
        ("title", "title"),
        ("role", "role"),
        ("description", "description"),
        ("tech_stack", "techStack", "tech_stack"),
        ("project_url", "projectUrl", "project_url"),
    ])
    return {"status": "ok"}


@router.put("/profile/certifications")
def update_certifications(items: list = Body(...), user: dict = Depends(get_current_user)):
    profile = get_or_create_profile(user["user_id"])
    for i, item in enumerate(items):
        name = _get_val(item, "name")
        if not name or not str(name).strip():
            raise HTTPException(status_code=422, detail=f"Certification #{i+1}: Name is required")

    replace_section("profile_certifications", profile["id"], items, [
        ("name", "name"),
        ("issuer", "issuer"),
        ("issue_date", "issueDate", "issue_date"),
        ("expiry_date", "expiryDate", "expiry_date"),
        ("credential_id", "credentialId", "credential_id"),
        ("credential_url", "credentialUrl", "credential_url"),
    ])
    return {"status": "ok"}


@router.put("/profile/publications")
def update_publications(items: list = Body(...), user: dict = Depends(get_current_user)):
    profile = get_or_create_profile(user["user_id"])
    replace_section("profile_publications", profile["id"], items, [
        ("title", "title"),
        ("publisher", "publisher"),
        ("date", "date"),
        ("url", "url"),
        ("co_authors", "coAuthors", "co_authors"),
        ("description", "description"),
    ])
    return {"status": "ok"}


@router.put("/profile/awards")
def update_awards(items: list = Body(...), user: dict = Depends(get_current_user)):
    profile = get_or_create_profile(user["user_id"])
    replace_section("profile_awards", profile["id"], items, [
        ("title", "title"),
        ("issuer", "issuer"),
        ("date", "date"),
        ("description", "description"),
    ])
    return {"status": "ok"}


@router.put("/profile/languages")
def update_languages(items: list = Body(...), user: dict = Depends(get_current_user)):
    profile = get_or_create_profile(user["user_id"])
    replace_section("profile_languages", profile["id"], items, [
        ("language", "language"),
        ("proficiency", "proficiency"),
    ])
    return {"status": "ok"}


@router.put("/profile/volunteer")
def update_volunteer(items: list = Body(...), user: dict = Depends(get_current_user)):
    profile = get_or_create_profile(user["user_id"])
    replace_section("profile_volunteer", profile["id"], items, [
        ("organization", "organization"),
        ("role", "role"),
        ("location", "location"),
        ("start_date", "startDate", "start_date"),
        ("end_date", "endDate", "end_date"),
        ("description", "description"),
    ])
    return {"status": "ok"}
