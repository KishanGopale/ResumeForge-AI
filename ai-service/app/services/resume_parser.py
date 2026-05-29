import re
import fitz  # PyMuPDF
from docx import Document
from app.services.llm_client import query_llm_json


def extract_text_from_pdf(file_bytes: bytes) -> str:
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    text = ""
    for page in doc:
        text += page.get_text()
    doc.close()
    return text


def extract_text_from_docx(file_bytes: bytes) -> str:
    import io
    doc = Document(io.BytesIO(file_bytes))
    return "\n".join([p.text for p in doc.paragraphs])


def extract_text_from_txt(file_bytes: bytes) -> str:
    return file_bytes.decode("utf-8", errors="ignore")


def extract_text(file_bytes: bytes, filename: str) -> str:
    ext = filename.rsplit(".", 1)[-1].lower()
    if ext == "pdf":
        return extract_text_from_pdf(file_bytes)
    elif ext in ("docx", "doc"):
        return extract_text_from_docx(file_bytes)
    elif ext == "txt":
        return extract_text_from_txt(file_bytes)
    else:
        raise ValueError(f"Unsupported file type: {ext}")


# ============================================
# RULE-BASED EXTRACTION (always works, no LLM)
# ============================================
def extract_email(text: str) -> str:
    match = re.search(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', text)
    return match.group(0) if match else ""


def extract_phone(text: str) -> str:
    patterns = [
        r'[\+]?[0-9]{1,3}[-.\s]?[0-9]{4,5}[-.\s]?[0-9]{4,5}',
        r'[\+]?[0-9]{10,13}',
        r'\(\d{3}\)\s?\d{3}[-.\s]?\d{4}',
    ]
    for p in patterns:
        match = re.search(p, text)
        if match:
            return match.group(0).strip()
    return ""


def extract_linkedin(text: str) -> str:
    # First try to find full URL
    match = re.search(r'(https?://(?:www\.)?linkedin\.com/in/[^\s,)]+)', text, re.IGNORECASE)
    if match:
        return match.group(1).rstrip('/')
    # Then try linkedin.com/in/username pattern
    match = re.search(r'linkedin\.com/in/([a-zA-Z0-9_-]+)', text, re.IGNORECASE)
    if match:
        return f"linkedin.com/in/{match.group(1)}"
    return ""


def extract_github(text: str) -> str:
    match = re.search(r'(?:github\.com/|GitHub:\s*)([a-zA-Z0-9_-]+)', text, re.IGNORECASE)
    if match:
        return f"github.com/{match.group(1)}"
    match = re.search(r'(https?://[^\s]*github\.com/[^\s,)]+)', text, re.IGNORECASE)
    return match.group(1) if match else ""


def extract_name(text: str) -> str:
    """Extract name — usually the first non-empty line of a resume."""
    lines = [l.strip() for l in text.split('\n') if l.strip()]
    for line in lines[:5]:
        # Skip lines that look like headers, emails, phones, urls
        if '@' in line or 'http' in line.lower() or re.match(r'^[\d\+\(]', line):
            continue
        if len(line) < 50 and not any(kw in line.lower() for kw in ['resume', 'curriculum', 'cv', 'objective', 'summary', 'address']):
            # Likely a name
            clean = re.sub(r'[|•·,]', ' ', line).strip()
            if clean and len(clean.split()) <= 5:
                return clean
    return ""


def extract_skills_regex(text: str) -> list:
    """Extract skills using keyword matching."""
    known_skills = [
        "Python", "Java", "JavaScript", "TypeScript", "C++", "C#", "C", "Go", "Rust", "Ruby", "PHP", "Swift", "Kotlin", "Dart",
        "React", "React.js", "Angular", "Vue", "Vue.js", "Next.js", "Svelte", "jQuery",
        "Node.js", "Express", "Express.js", "Django", "Flask", "FastAPI", "Spring Boot", "Spring",
        "HTML", "HTML5", "CSS", "CSS3", "Tailwind", "Tailwind CSS", "Bootstrap", "SASS", "SCSS",
        "MySQL", "PostgreSQL", "MongoDB", "SQLite", "Redis", "Firebase", "DynamoDB", "Cassandra",
        "AWS", "Azure", "GCP", "Google Cloud", "Docker", "Kubernetes", "Jenkins", "CI/CD", "Terraform",
        "Git", "GitHub", "GitLab", "Bitbucket", "Linux", "Bash",
        "REST", "REST API", "RESTful", "GraphQL", "gRPC", "WebSocket",
        "TensorFlow", "PyTorch", "Scikit-learn", "Pandas", "NumPy", "OpenCV", "NLTK",
        "Machine Learning", "Deep Learning", "AI", "NLP", "Computer Vision", "Data Science",
        "SQL", "NoSQL", "ORM", "Hibernate", "JPA",
        "Figma", "Jira", "Trello", "Postman", "VS Code", "IntelliJ",
        "Agile", "Scrum", "Kanban",
    ]

    found = []
    text_lower = text.lower()
    for skill in known_skills:
        # Word boundary match
        pattern = r'\b' + re.escape(skill.lower()) + r'\b'
        if re.search(pattern, text_lower):
            found.append(skill)

    return list(set(found))


def categorize_skill(skill: str) -> str:
    """Auto-categorize a skill."""
    categories = {
        "Languages": ["python", "java", "javascript", "typescript", "c++", "c#", "c", "go", "rust", "ruby", "php", "swift", "kotlin", "dart", "sql"],
        "Frontend": ["react", "angular", "vue", "next.js", "svelte", "jquery", "html", "html5", "css", "css3", "tailwind", "bootstrap", "sass", "scss"],
        "Backend": ["node.js", "express", "django", "flask", "fastapi", "spring boot", "spring"],
        "Database": ["mysql", "postgresql", "mongodb", "sqlite", "redis", "firebase", "dynamodb", "cassandra", "nosql"],
        "DevOps": ["aws", "azure", "gcp", "google cloud", "docker", "kubernetes", "jenkins", "ci/cd", "terraform", "linux", "bash"],
        "Tools": ["git", "github", "gitlab", "figma", "jira", "trello", "postman", "vs code", "intellij"],
        "Data Science": ["tensorflow", "pytorch", "scikit-learn", "pandas", "numpy", "opencv", "nltk", "machine learning", "deep learning", "ai", "nlp", "computer vision", "data science"],
    }
    skill_lower = skill.lower()
    for cat, keywords in categories.items():
        if skill_lower in keywords:
            return cat
    return "Other"


def rule_based_parse(text: str) -> dict:
    """Extract as much as possible without LLM."""
    skills_found = extract_skills_regex(text)

    return {
        "name": extract_name(text),
        "email": extract_email(text),
        "phone": extract_phone(text),
        "linkedin": extract_linkedin(text),
        "github": extract_github(text),
        "summary": "",
        "skills": [{"skill_name": s, "category": categorize_skill(s), "proficiency": ""} for s in skills_found],
        "experience": [],
        "education": [],
        "projects": [],
        "certifications": [],
    }


# ============================================
# LLM-BASED EXTRACTION (detailed, needs API)
# ============================================
PARSE_SYSTEM = """You are a resume parser. Extract ALL structured data from the resume text COMPLETELY — do not truncate or summarize.

Return ONLY valid JSON with this exact structure:
{
  "name": "full name of the person",
  "email": "email address",
  "phone": "phone number with country code",
  "linkedin": "full linkedin url",
  "github": "full github url",
  "summary": "COMPLETE objective/summary section — copy the ENTIRE paragraph, do not shorten it",
  "skills": [
    {"skill_name": "Python", "category": "Languages", "proficiency": ""},
    {"skill_name": "React", "category": "Frontend", "proficiency": ""}
  ],
  "experience": [
    {"company": "Company Name", "role": "Job Title", "location": "City, Country", "start_date": "Jan 2020", "end_date": "Present", "description": "EVERY bullet point from this job, joined with newlines. Do NOT skip any bullet."}
  ],
  "education": [
    {"institution": "Full University Name", "degree": "B.Tech", "field_of_study": "Computer Science", "start_year": "2020", "end_year": "2024", "gpa": "8.5"}
  ],
  "projects": [
    {"title": "Project Name", "description": "COMPLETE project description with ALL bullet points joined by newlines", "tech_stack": "React, Node.js, MongoDB", "project_url": "github.com/..."}
  ],
  "certifications": [
    {"name": "AWS Certified", "issuer": "Amazon"}
  ]
}

CRITICAL RULES:
- Extract EVERY technical skill mentioned ANYWHERE in the resume
- Categorize skills as: Languages, Frontend, Backend, Database, DevOps, Tools, Frameworks, Data Science, Other
- For education include ALL levels: SSC/10th, HSC/12th, Diploma, Bachelor's, Master's, PhD
- For experience: include ALL bullet points VERBATIM — do NOT summarize or skip bullets
- For projects: include ALL bullet points VERBATIM — do NOT summarize
- For summary/objective: copy the ENTIRE text, not just first line
- Use empty string "" for missing fields, never null
- Do NOT truncate any field — include full content"""


def normalize_skills(parsed: dict) -> list:
    """Normalize skills from various LLM output formats."""
    raw_skills = parsed.get("skills", [])
    normalized = []
    seen = set()
    for s in raw_skills:
        if isinstance(s, str):
            name = s.strip()
            if name and name.lower() not in seen:
                normalized.append({"skill_name": name, "category": categorize_skill(name), "proficiency": ""})
                seen.add(name.lower())
        elif isinstance(s, dict):
            name = (s.get("skill_name") or s.get("name") or s.get("skill") or "").strip()
            if name and name.lower() not in seen:
                normalized.append({
                    "skill_name": name,
                    "category": s.get("category", "") or categorize_skill(name),
                    "proficiency": s.get("proficiency", s.get("level", ""))
                })
                seen.add(name.lower())
    return normalized


def merge_results(rule_based: dict, llm_based: dict) -> dict:
    """Merge rule-based and LLM results. LLM wins for complex fields, rule-based fills gaps."""
    result = {}

    # Personal info: use LLM if available, fallback to regex
    for field in ["name", "email", "phone", "linkedin", "github", "summary"]:
        llm_val = llm_based.get(field, "")
        rule_val = rule_based.get(field, "")
        result[field] = llm_val if (llm_val and str(llm_val).strip()) else rule_val

    # Skills: merge both, deduplicate
    all_skills = {}
    for s in rule_based.get("skills", []):
        key = s["skill_name"].lower()
        if key not in all_skills:
            all_skills[key] = s
    for s in llm_based.get("skills", []):
        key = s["skill_name"].lower()
        all_skills[key] = s  # LLM version wins (better categorization)
    result["skills"] = list(all_skills.values())

    # Complex sections: use LLM only (regex can't extract these well)
    for section in ["experience", "education", "projects", "certifications"]:
        result[section] = llm_based.get(section, [])

    return result


def parse_resume(file_bytes: bytes, filename: str, api_key: str = None, provider: str = "gemini") -> dict:
    """Hybrid parsing: regex first (always works), then LLM for details."""
    text = extract_text(file_bytes, filename)

    # Step 1: Rule-based extraction (always works, no API needed)
    rule_result = rule_based_parse(text)
    print(f"[Parser] Rule-based: name={rule_result['name']}, email={rule_result['email']}, skills={len(rule_result['skills'])}")

    # Step 2: LLM extraction (needs API key, may fail)
    llm_result = {}
    if api_key:
        try:
            prompt = f"Parse this resume and extract ALL structured data including every skill:\n\n{text}"
            llm_result = query_llm_json(prompt, PARSE_SYSTEM, api_key=api_key, provider=provider)
            llm_result["skills"] = normalize_skills(llm_result)
            print(f"[Parser] LLM: name={llm_result.get('name')}, skills={len(llm_result.get('skills', []))}, exp={len(llm_result.get('experience', []))}")
        except Exception as e:
            print(f"[Parser] LLM failed: {e}. Using rule-based only.")
    else:
        print("[Parser] No API key. Using rule-based parsing only.")

    # Step 3: Merge — LLM for detail, regex fills gaps
    if llm_result:
        result = merge_results(rule_result, llm_result)
    else:
        result = rule_result

    print(f"[Parser] Final: name={result.get('name')}, email={result.get('email')}, skills={len(result.get('skills', []))}")
    return result
