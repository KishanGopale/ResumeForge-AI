import os
import subprocess
import tempfile
import json
from app.services.llm_client import query_llm_json
from app.services.rag_service import retrieve_relevant

TEMPLATES_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "..", "templates")
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "generated")

GENERATE_SYSTEM = """You are an expert resume writer and ATS optimization specialist.
Your job is to CREATE A TAILORED 1-PAGE RESUME that maximizes the candidate's chances for the specific job.

IMPORTANT: The final resume MUST fit on 1 page (max 2 pages for very experienced candidates). Be CONCISE.

You will receive:
1. A Job Description (JD)
2. The candidate's complete profile data (skills, experience, projects, education)
3. RAG-retrieved relevant chunks from their resume(s)

Your task is NOT to copy the profile as-is. You must STRATEGICALLY SELECT, CONDENSE, and REWRITE:

## SUMMARY / OBJECTIVE (2-3 sentences MAX)
- Write a NEW concise summary specifically for THIS job
- Mention: job title + years of experience + 2-3 key JD skills
- DO NOT copy the original summary. Write a fresh one targeting this role.
- Keep it under 50 words.

## SKILLS (4-6 categories, most relevant first)
- From ALL candidate's skills, pick ONLY those relevant to the JD
- JD-required skills go FIRST in each category
- Group into 4-6 categories max (e.g., Languages, Frameworks, AI/ML, Tools, Databases)
- If candidate has 40 skills but JD needs 10, show those 10 first + 5-8 supporting skills
- DO NOT add skills the candidate doesn't have

## EXPERIENCE (3-4 bullets per job, JD-focused)
- Include ALL experience entries
- REWRITE bullets — do NOT copy from profile verbatim
- Each job: MAX 3-4 bullets (pick the most JD-relevant ones)
- Each bullet must:
  - Start with action verb (Built, Developed, Led, Implemented, Designed, Optimized)
  - Include JD keywords naturally
  - Show impact with numbers when possible (%, users, scale)
  - Be 1 line long, not 2-3 lines
- If original has 8 bullets, condense to best 3-4 that match JD

## PROJECTS (TOP 2-3 ONLY)
- Select ONLY 2-3 most relevant projects matching JD tech stack
- Each project: MAX 2-3 bullets
- Highlight tech that matches JD requirements
- Skip projects irrelevant to this role

## EDUCATION (brief)
- Include highest degree + any relevant certifications
- Add relevant coursework ONLY if directly mentioned in JD
- Keep each entry to 1-2 lines

## ATS SCORE (honest 0-100)
- Keyword match percentage between resume and JD
- Score 80+ only if candidate is a strong match
- Score 50-70 for partial match
- Score below 50 for weak match

Return ONLY valid JSON:
{
  "name": "candidate's real name",
  "email": "candidate's real email",
  "phone": "candidate's real phone",
  "linkedin": "candidate's linkedin",
  "github": "candidate's github",
  "summary": "NEW tailored summary for this specific job",
  "skills": [{"category": "Languages", "items": "JavaScript, Python, Java"}, {"category": "Frameworks", "items": "React, Node.js, Express"}],
  "experience": [{"company": "Real Company", "role": "Real Role", "location": "City", "dates": "Jan 2023 - Present", "bullets": ["Rewritten bullet with JD keywords...", "Another optimized bullet..."]}],
  "education": [{"institution": "Real University", "degree": "Real Degree", "dates": "2020 - 2024", "details": "GPA: X.X, Relevant coursework: ..."}],
  "projects": [{"title": "Most Relevant Project", "tech": "JD-matching tech stack", "bullets": ["Rewritten to highlight JD relevance..."]}],
  "ats_score": 75
}

ABSOLUTE RULES:
1. NEVER fabricate experience, companies, or skills the candidate doesn't have
2. ALWAYS use candidate's real name, email, phone — no placeholders
3. REWRITE and CONDENSE bullets — don't copy verbatim, make them shorter and JD-focused
4. SELECT only top 2-3 projects matching JD — never dump all projects
5. PRIORITIZE JD skills first in every category
6. KEEP IT CONCISE — this must fit on 1 page. Short bullets, fewer entries, no filler
7. Summary must be NEW — not copied from profile, written for THIS specific job"""


def generate_resume_content(user_id: int, jd_data: dict, profile_data: dict, api_key: str = None, provider: str = "gemini") -> dict:
    """Use RAG + LLM to generate a JD-tailored resume."""

    jd_text = jd_data.get("raw_text", "") or json.dumps(jd_data)

    # RAG: retrieve most relevant chunks for this JD
    relevant = retrieve_relevant(user_id, jd_text)
    relevant_text = "\n".join([f"- [relevance:{c.get('relevance', '?')}] [{c['type']}] {c['text']}" for c in relevant])

    # Extract JD keywords for emphasis
    jd_keywords = ""
    if jd_data.get("required_skills"):
        try:
            skills = json.loads(jd_data["required_skills"]) if isinstance(jd_data["required_skills"], str) else jd_data["required_skills"]
            jd_keywords = ", ".join(skills) if isinstance(skills, list) else str(skills)
        except:
            pass
    if jd_data.get("keywords"):
        try:
            kw = json.loads(jd_data["keywords"]) if isinstance(jd_data["keywords"], str) else jd_data["keywords"]
            if isinstance(kw, list):
                jd_keywords += ", " + ", ".join(kw) if jd_keywords else ", ".join(kw)
        except:
            pass

    # Build candidate data blocks
    personal = f"""=== CANDIDATE'S PERSONAL INFO (use exactly as-is) ===
Name: {profile_data.get('full_name', '') or 'N/A'}
Email: {profile_data.get('email', '') or 'N/A'}
Phone: {profile_data.get('phone', '') or 'N/A'}
LinkedIn: {profile_data.get('linkedin', '') or 'N/A'}
GitHub: {profile_data.get('github', '') or 'N/A'}
Location: {profile_data.get('location', '') or 'N/A'}"""

    skills_list = [s.get("skill_name", "") for s in profile_data.get("skills", []) if s.get("skill_name")]
    skills_text = ", ".join(skills_list) if skills_list else "N/A"

    exp_text = ""
    for i, exp in enumerate(profile_data.get("experience", []), 1):
        exp_text += f"\n[EXP-{i}] {exp.get('role', '')} at {exp.get('company', '')} | {exp.get('location', '')} | {exp.get('start_date', '')} - {exp.get('end_date', '') or 'Present'}\n{exp.get('description', '')}\n"

    proj_text = ""
    for i, proj in enumerate(profile_data.get("projects", []), 1):
        proj_text += f"\n[PROJ-{i}] {proj.get('title', '')} | Tech: {proj.get('tech_stack', '')}\n{proj.get('description', '')}\n"

    edu_text = ""
    for edu in profile_data.get("education", []):
        edu_text += f"\n- {edu.get('degree', '')} in {edu.get('field_of_study', '')} from {edu.get('institution', '')} ({edu.get('start_year', '')}-{edu.get('end_year', '')}), GPA: {edu.get('gpa', '')}, Coursework: {edu.get('coursework', '')}"

    cert_text = ", ".join([c.get("name", "") for c in profile_data.get("certifications", []) if c.get("name")])

    prompt = f"""{personal}

=== CANDIDATE'S ALL SKILLS ({len(skills_list)} total) ===
{skills_text}

=== CANDIDATE'S EXPERIENCE ===
{exp_text or 'None'}

=== CANDIDATE'S ALL PROJECTS ({len(profile_data.get('projects', []))} total) ===
{proj_text or 'None'}

=== CANDIDATE'S EDUCATION ===
{edu_text or 'None'}

=== CANDIDATE'S CERTIFICATIONS ===
{cert_text or 'None'}

=== RAG-RETRIEVED RELEVANT DATA ===
{relevant_text or 'None'}

=== TARGET JOB DESCRIPTION ===
{jd_text}

=== JD KEY SKILLS/KEYWORDS TO PRIORITIZE ===
{jd_keywords or 'Extract from JD above'}

---

NOW: Create a TAILORED resume. Do NOT just copy the profile.
- Write a NEW summary targeting this specific job
- SELECT only JD-relevant skills, put them first
- REWRITE experience bullets with JD keywords
- PICK only top 2-4 projects most relevant to this JD
- Calculate honest ATS match score"""

    result = query_llm_json(prompt, GENERATE_SYSTEM, api_key=api_key, provider=provider)

    # Force-correct personal info (LLM sometimes ignores)
    if profile_data.get("full_name"):
        result["name"] = profile_data["full_name"]
    if profile_data.get("email"):
        result["email"] = profile_data["email"]
    if profile_data.get("phone"):
        result["phone"] = profile_data["phone"]
    if profile_data.get("linkedin"):
        result["linkedin"] = profile_data["linkedin"]
    if profile_data.get("github"):
        result["github"] = profile_data["github"]

    return result


def escape_latex(text: str) -> str:
    if not text:
        return ""
    replacements = {
        "&": r"\&", "%": r"\%", "$": r"\$", "#": r"\#",
        "_": r"\_", "{": r"\{", "}": r"\}",
        "~": r"\textasciitilde{}", "^": r"\textasciicircum{}",
    }
    for char, replacement in replacements.items():
        text = text.replace(char, replacement)
    return text


def render_latex(content: dict, template_name: str) -> str:
    name = escape_latex(content.get("name", "Your Name"))
    email = escape_latex(content.get("email", ""))
    phone = escape_latex(content.get("phone", ""))
    summary = escape_latex(content.get("summary", ""))

    skills_tex = ""
    for s in content.get("skills", []):
        skills_tex += f"\\resumeSubItem{{{escape_latex(s.get('category', ''))}}}{{{escape_latex(s.get('items', ''))}}}\n"

    exp_tex = ""
    for exp in content.get("experience", []):
        exp_tex += f"\\resumeSubheading{{{escape_latex(exp.get('company', ''))}}}{{{escape_latex(exp.get('location', ''))}}}{{{escape_latex(exp.get('role', ''))}}}{{{escape_latex(exp.get('dates', ''))}}}\n"
        exp_tex += "\\resumeItemListStart\n"
        for bullet in exp.get("bullets", []):
            exp_tex += f"\\resumeItem{{{escape_latex(bullet)}}}\n"
        exp_tex += "\\resumeItemListEnd\n"

    edu_tex = ""
    for edu in content.get("education", []):
        edu_tex += f"\\resumeSubheading{{{escape_latex(edu.get('institution', ''))}}}{{{escape_latex(edu.get('dates', ''))}}}{{{escape_latex(edu.get('degree', ''))}}}{{{escape_latex(edu.get('details', ''))}}}\n"

    proj_tex = ""
    for proj in content.get("projects", []):
        proj_tex += f"\\resumeProjectHeading{{\\textbf{{{escape_latex(proj.get('title', ''))}}} $|$ \\emph{{{escape_latex(proj.get('tech', ''))}}}}}{{}}\n"
        proj_tex += "\\resumeItemListStart\n"
        for bullet in proj.get("bullets", []):
            proj_tex += f"\\resumeItem{{{escape_latex(bullet)}}}\n"
        proj_tex += "\\resumeItemListEnd\n"

    latex_doc = r"""\documentclass[a4paper,11pt]{article}
\usepackage{latexsym}\usepackage[empty]{fullpage}\usepackage{titlesec}
\usepackage[usenames,dvipsnames]{color}\usepackage{enumitem}
\usepackage[pdftex]{hyperref}\usepackage{fancyhdr}
\pagestyle{fancy}\fancyhf{}\fancyfoot{}
\renewcommand{\headrulewidth}{0pt}\renewcommand{\footrulewidth}{0pt}
\addtolength{\oddsidemargin}{-0.530in}\addtolength{\evensidemargin}{-0.375in}
\addtolength{\textwidth}{1in}\addtolength{\topmargin}{-.45in}
\addtolength{\textheight}{1in}
\urlstyle{rm}\raggedbottom\raggedright\setlength{\tabcolsep}{0in}
\titleformat{\section}{\vspace{-10pt}\scshape\raggedright\large}{}{0em}{}[\color{black}\titlerule \vspace{-6pt}]
\newcommand{\resumeItem}[1]{\item\small{{#1 \vspace{-2pt}}}}
\newcommand{\resumeSubheading}[4]{\vspace{-1pt}\item\begin{tabular*}{0.97\textwidth}{l@{\extracolsep{\fill}}r}\textbf{#1} & #2 \\\textit{#3} & \textit{#4} \\\end{tabular*}\vspace{-5pt}}
\newcommand{\resumeSubItem}[2]{\item\small{\textbf{#1}{: #2 \vspace{-2pt}}}}
\newcommand{\resumeProjectHeading}[2]{\item\begin{tabular*}{0.97\textwidth}{l@{\extracolsep{\fill}}r}#1 & #2 \\\end{tabular*}\vspace{-5pt}}
\renewcommand{\labelitemii}{$\circ$}
\newcommand{\resumeSubHeadingListStart}{\begin{itemize}[leftmargin=*]}
\newcommand{\resumeSubHeadingListEnd}{\end{itemize}}
\newcommand{\resumeItemListStart}{\begin{itemize}}
\newcommand{\resumeItemListEnd}{\end{itemize}\vspace{-5pt}}
\begin{document}
\begin{tabular*}{\textwidth}{l@{\extracolsep{\fill}}r}
  \textbf{{\LARGE """ + name + r"""}} & Email: \href{mailto:""" + email + r"""}{""" + email + r"""} \\
  & Mobile: """ + phone + r""" \\
\end{tabular*}
\section{Summary}\small{""" + summary + r"""}
\section{Skills}\resumeSubHeadingListStart
""" + skills_tex + r"""\resumeSubHeadingListEnd
\section{Experience}\resumeSubHeadingListStart
""" + exp_tex + r"""\resumeSubHeadingListEnd
\section{Projects}\resumeSubHeadingListStart
""" + proj_tex + r"""\resumeSubHeadingListEnd
\section{Education}\resumeSubHeadingListStart
""" + edu_tex + r"""\resumeSubHeadingListEnd
\end{document}"""

    return latex_doc


def compile_pdf(latex_content: str, user_id: int, resume_id: str) -> str:
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmpdir:
        tex_path = os.path.join(tmpdir, "resume.tex")
        with open(tex_path, "w", encoding="utf-8") as f:
            f.write(latex_content)
        for _ in range(2):
            result = subprocess.run(
                ["pdflatex", "-interaction=nonstopmode", "-output-directory", tmpdir, tex_path],
                capture_output=True, text=True, timeout=60)
        pdf_source = os.path.join(tmpdir, "resume.pdf")
        if not os.path.exists(pdf_source):
            raise RuntimeError(f"PDF compilation failed")
        pdf_dest = os.path.join(OUTPUT_DIR, f"resume_{user_id}_{resume_id}.pdf")
        import shutil
        shutil.copy2(pdf_source, pdf_dest)
    return pdf_dest
