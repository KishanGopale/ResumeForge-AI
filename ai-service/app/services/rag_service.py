import chromadb
from sentence_transformers import SentenceTransformer

embedding_model = SentenceTransformer("all-MiniLM-L6-v2")
chroma_client = chromadb.PersistentClient(path="./chroma_data")


def get_user_collection(user_id: int):
    return chroma_client.get_or_create_collection(
        name=f"user_{user_id}",
        metadata={"hnsw:space": "cosine"},
    )


def chunk_text(text: str, chunk_size: int = 500, overlap: int = 100) -> list:
    """Split text into overlapping chunks for better retrieval."""
    if not text or len(text.strip()) < 20:
        return []
    words = text.split()
    chunks = []
    i = 0
    while i < len(words):
        chunk = " ".join(words[i:i + chunk_size])
        if chunk.strip():
            chunks.append(chunk)
        i += chunk_size - overlap
    return chunks


def index_user_data(user_id: int, profile_data: dict, raw_resume_texts: list = None):
    """Index ALL user data into ChromaDB — profile sections + full resume text."""
    collection = get_user_collection(user_id)

    documents = []
    metadatas = []
    ids = []

    # === FULL RESUME RAW TEXT (most important for RAG) ===
    if raw_resume_texts:
        for ri, resume_text in enumerate(raw_resume_texts):
            chunks = chunk_text(resume_text, chunk_size=300, overlap=50)
            for ci, chunk in enumerate(chunks):
                documents.append(chunk)
                metadatas.append({"type": "resume_raw", "resume_index": ri, "chunk_index": ci})
                ids.append(f"resume_{ri}_chunk_{ci}")

    # === SUMMARY ===
    summary = profile_data.get("summary", "")
    if summary and len(summary.strip()) > 10:
        documents.append(f"Professional Summary: {summary}")
        metadatas.append({"type": "summary", "index": 0})
        ids.append("summary_0")

    # === SKILLS (group by category for better matching) ===
    skills_by_cat = {}
    for s in profile_data.get("skills", []):
        cat = s.get("category", "Other") or "Other"
        name = s.get("skill_name", "")
        if name:
            skills_by_cat.setdefault(cat, []).append(name)

    for i, (cat, skill_list) in enumerate(skills_by_cat.items()):
        text = f"Skills - {cat}: {', '.join(skill_list)}"
        documents.append(text)
        metadatas.append({"type": "skill_group", "index": i})
        ids.append(f"skillgrp_{i}")

    # === EXPERIENCE (full description as one chunk per entry) ===
    for i, exp in enumerate(profile_data.get("experience", [])):
        text = f"Work Experience: {exp.get('role', '')} at {exp.get('company', '')} ({exp.get('start_date', '')} - {exp.get('end_date', 'Present')}), {exp.get('location', '')}.\n{exp.get('description', '')}"
        documents.append(text)
        metadatas.append({"type": "experience", "index": i})
        ids.append(f"exp_{i}")

    # === EDUCATION ===
    for i, edu in enumerate(profile_data.get("education", [])):
        text = f"Education: {edu.get('degree', '')} in {edu.get('field_of_study', '')} from {edu.get('institution', '')} ({edu.get('start_year', '')}-{edu.get('end_year', '')}). GPA: {edu.get('gpa', '')}. Coursework: {edu.get('coursework', '')}. {edu.get('description', '')}"
        documents.append(text)
        metadatas.append({"type": "education", "index": i})
        ids.append(f"edu_{i}")

    # === PROJECTS (full description) ===
    for i, proj in enumerate(profile_data.get("projects", [])):
        text = f"Project: {proj.get('title', '')} | Tech: {proj.get('tech_stack', '')} | Role: {proj.get('role', '')}\n{proj.get('description', '')}"
        documents.append(text)
        metadatas.append({"type": "project", "index": i})
        ids.append(f"proj_{i}")

    # === CERTIFICATIONS ===
    for i, cert in enumerate(profile_data.get("certifications", [])):
        text = f"Certification: {cert.get('name', '')} by {cert.get('issuer', '')}. ID: {cert.get('credential_id', '')}"
        documents.append(text)
        metadatas.append({"type": "certification", "index": i})
        ids.append(f"cert_{i}")

    # === PUBLICATIONS ===
    for i, pub in enumerate(profile_data.get("publications", [])):
        text = f"Publication: {pub.get('title', '')} in {pub.get('publisher', '')}. {pub.get('co_authors', '')}. {pub.get('description', '')}"
        documents.append(text)
        metadatas.append({"type": "publication", "index": i})
        ids.append(f"pub_{i}")

    # === AWARDS ===
    for i, award in enumerate(profile_data.get("awards", [])):
        text = f"Award: {award.get('title', '')} from {award.get('issuer', '')}. {award.get('description', '')}"
        documents.append(text)
        metadatas.append({"type": "award", "index": i})
        ids.append(f"award_{i}")

    # === LANGUAGES ===
    langs = [f"{l.get('language', '')} ({l.get('proficiency', '')})" for l in profile_data.get("languages", []) if l.get("language")]
    if langs:
        documents.append(f"Languages: {', '.join(langs)}")
        metadatas.append({"type": "language", "index": 0})
        ids.append("lang_0")

    # === VOLUNTEER ===
    for i, vol in enumerate(profile_data.get("volunteer_experience", [])):
        text = f"Volunteer: {vol.get('role', '')} at {vol.get('organization', '')}. {vol.get('description', '')}"
        documents.append(text)
        metadatas.append({"type": "volunteer", "index": i})
        ids.append(f"vol_{i}")

    if documents:
        # Clear entire collection and recreate
        try:
            chroma_client.delete_collection(f"user_{user_id}")
        except Exception:
            pass
        collection = get_user_collection(user_id)

        embeddings = embedding_model.encode(documents).tolist()
        collection.add(
            documents=documents,
            embeddings=embeddings,
            metadatas=metadatas,
            ids=ids,
        )
        print(f"[VectorDB] Indexed {len(documents)} chunks for user {user_id}")


def retrieve_relevant(user_id: int, jd_text: str, top_k: int = 25) -> list:
    """Retrieve the most relevant user data chunks for a given JD."""
    collection = get_user_collection(user_id)

    if collection.count() == 0:
        return []

    query_embedding = embedding_model.encode([jd_text]).tolist()

    results = collection.query(
        query_embeddings=query_embedding,
        n_results=min(top_k, collection.count()),
        include=["documents", "metadatas", "distances"],
    )

    relevant_chunks = []
    if results and results["documents"]:
        for doc, meta, dist in zip(results["documents"][0], results["metadatas"][0], results["distances"][0]):
            if not doc:
                continue
            relevance = round(1 - dist, 3)
            relevant_chunks.append({
                "text": doc,
                "type": meta.get("type", "unknown") if meta else "unknown",
                "relevance": relevance,
            })

    relevant_chunks.sort(key=lambda x: x["relevance"], reverse=True)
    return relevant_chunks
