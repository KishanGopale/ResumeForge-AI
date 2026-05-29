from app.services.llm_client import query_llm_json

JD_SYSTEM = """You are a job description analyzer. Extract structured data from the JD text.
Return ONLY valid JSON with this exact structure:
{
  "job_title": "string",
  "company": "string",
  "required_skills": ["string"],
  "preferred_skills": ["string"],
  "experience_years": number_or_null,
  "key_responsibilities": ["string"],
  "keywords": ["string"]
}"""


def parse_jd(raw_text: str, api_key: str = None, provider: str = "gemini") -> dict:
    prompt = f"Analyze this job description and extract structured data:\n\n{raw_text}"
    return query_llm_json(prompt, JD_SYSTEM, api_key=api_key, provider=provider)
