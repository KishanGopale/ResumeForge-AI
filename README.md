# ResumeForge AI

An AI-powered resume builder that takes your existing resumes + a job description and generates a tailored, ATS-optimized resume automatically using RAG (Retrieval-Augmented Generation).

## Features

- **AI Resume Parsing** - Upload PDF/DOCX/TXT resumes, AI extracts and structures all your data
- **Smart Profile Auto-Fill** - Automatically fills 11 profile sections with deduplication across multiple resumes
- **Job Description Analysis** - Paste or upload JD, AI extracts title, skills, and keywords
- **RAG-Powered Generation** - Matches JD keywords to your profile data using ChromaDB vector search
- **Multiple LLM Support** - Groq (Llama 3.3 70B) and Google Gemini 2.0 Flash with auto-retry on rate limits
- **5 Resume Templates** - Professional LaTeX-inspired CSS templates with live previews
- **ATS Scoring** - AI rates resume-JD match percentage
- **Inline Editing** - Edit any section of the generated resume before downloading
- **Print-to-PDF Export** - Browser-native PDF generation, no server tools needed
- **JWT Authentication** - Secure user registration and login
- **User-Provided API Keys** - No server-side AI costs, users bring their own free API keys

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + Plain CSS |
| Backend API | FastAPI (Python) |
| Authentication | Custom JWT (HMAC-SHA256) |
| Database | SQLite (zero setup, file-based) |
| Vector Database | ChromaDB |
| Embeddings | Sentence-Transformers (all-MiniLM-L6-v2) |
| LLM Providers | Groq (Llama 3.3 70B) / Gemini 2.0 Flash |
| Resume Parsing | PyMuPDF + python-docx + LLM |
| HTTP Client | Axios |
| Routing | React Router v7 |
| Notifications | React Hot Toast |

## Project Structure

```
ResumeForge-AI/
├── frontend/                    # React + Vite
│   └── src/
│       ├── components/          # Layout, ProtectedRoute, TemplatePreview
│       ├── pages/               # Login, Register, Dashboard, UploadResume,
│       │                        # Profile, JobDescription, Templates,
│       │                        # Generate, GeneratedResumes, ResumeView, Settings
│       ├── context/             # AuthContext (JWT token management)
│       ├── services/            # api.js (Axios HTTP client)
│       └── styles/              # CSS stylesheets
│
├── ai-service/                  # Python FastAPI backend
│   ├── app/
│   │   ├── main.py              # FastAPI app + CORS + startup
│   │   ├── database.py          # SQLite schema + initialization
│   │   ├── routers/
│   │   │   ├── auth_router.py   # Register, login, JWT auth
│   │   │   ├── profile_router.py# 11-section profile CRUD
│   │   │   ├── resume_router.py # Upload, parse, auto-fill profile
│   │   │   ├── jd_router.py     # Job description upload + AI parsing
│   │   │   ├── template_router.py # Template listing
│   │   │   ├── generate_router.py # RAG + LLM resume generation
│   │   │   ├── apikey_router.py # User API key management
│   │   │   └── parse_router.py  # Resume parsing utilities
│   │   └── services/
│   │       ├── llm_client.py    # Groq + Gemini API with auto-retry
│   │       ├── resume_parser.py # PDF/DOCX/TXT extraction + LLM parsing
│   │       ├── jd_parser.py     # Job description structured extraction
│   │       ├── rag_service.py   # ChromaDB indexing + retrieval
│   │       └── resume_generator.py # RAG + LLM content generation
│   └── requirements.txt
│
└── templates/                   # LaTeX template source files
```

## Prerequisites

- **Python** 3.9+
- **Node.js** 18+
- **npm** 9+
- **Free API Key** (at least one):
  - [Groq](https://console.groq.com/keys) (Recommended - 30 req/min, 14,400 req/day)
  - [Google Gemini](https://aistudio.google.com/apikey) (Backup - 15 req/min, 1,500 req/day)

## Installation & Setup

### 1. Clone the repository

```bash
git clone https://github.com/KishanGopale/ResumeForge-AI.git
cd ResumeForge-AI
```

### 2. Backend Setup (FastAPI)

```bash
cd ai-service

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start the server
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Backend runs at: `http://localhost:8000`

### 3. Frontend Setup (React + Vite)

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend runs at: `http://localhost:5173`

### 4. Get Started

1. Open `http://localhost:5173` in your browser
2. **Register** a new account
3. Go to **Settings** and add your Groq or Gemini API key
4. **Upload** your existing resume(s) (PDF/DOCX/TXT)
5. Review your **Profile** (auto-filled from uploaded resumes)
6. **Add a Job Description** (paste text or upload file)
7. **Select a Template** from 5 available designs
8. Click **Generate** - AI creates a tailored resume
9. **Edit** inline if needed, then **Print to PDF**

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login and get JWT token |
| GET | `/api/profile` | Get user profile (11 sections) |
| PUT | `/api/profile` | Update full profile |
| PUT | `/api/profile/{section}` | Update specific section |
| POST | `/api/resumes/upload` | Upload resume file |
| POST | `/api/resumes/{id}/fill-profile` | Auto-fill profile from resume |
| POST | `/api/jd/upload` | Submit job description text |
| POST | `/api/jd/upload-file` | Upload JD file |
| GET | `/api/templates` | List available templates |
| POST | `/api/generate` | Generate tailored resume |
| GET | `/api/generate/history` | Get generation history |
| GET | `/api/generate/{id}/content` | Get generated resume content |
| PUT | `/api/generate/{id}/content` | Edit generated resume |
| GET | `/api/api-keys` | List user's API keys |
| POST | `/api/api-keys` | Add new API key |
| DELETE | `/api/api-keys/{id}` | Delete API key |

## Profile Sections

The profile supports 11 editable sections, all auto-filled from uploaded resumes:

1. **Personal Information** - Name, email, phone, location, LinkedIn, GitHub, portfolio
2. **Professional Summary**
3. **Skills** - Categorized (Languages, Frontend, Backend, Database, DevOps, Tools)
4. **Work Experience** - Company, role, location, dates, description
5. **Education** - Institution, degree, field, GPA, coursework, research
6. **Projects** - Title, role, tech stack, URL, description
7. **Certifications** - Name, issuer, dates, credential ID/URL
8. **Publications** - Title, publisher, date, co-authors, URL
9. **Awards & Honours**
10. **Languages** - With proficiency levels
11. **Volunteer Experience**

## How It Works

1. **Resume Parsing**: Uploaded resumes are parsed using PyMuPDF/python-docx to extract text, then an LLM structures the data into JSON
2. **Profile Building**: Parsed data is deduplicated and merged into the user's profile across multiple resume uploads
3. **Vector Indexing**: Profile data is embedded using Sentence-Transformers and stored in ChromaDB
4. **JD Analysis**: Job descriptions are parsed by the LLM to extract required skills, keywords, and role details
5. **RAG Retrieval**: JD keywords are matched against the vector database to find relevant profile data
6. **Resume Generation**: The LLM generates a tailored resume using retrieved profile data + JD requirements
7. **ATS Scoring**: The LLM rates how well the generated resume matches the job description

## Dependencies

### Backend (Python)
| Package | Purpose |
|---|---|
| FastAPI | Web framework |
| Uvicorn | ASGI server |
| PyMuPDF | PDF text extraction |
| python-docx | DOCX file parsing |
| ChromaDB | Vector database for RAG |
| Sentence-Transformers | Text embeddings |
| Requests | HTTP client for LLM APIs |
| Jinja2 | Template rendering |
| Pydantic | Data validation |
| python-multipart | File upload handling |

### Frontend (React)
| Package | Purpose |
|---|---|
| React 18 | UI framework |
| React Router v7 | Client-side routing |
| Axios | HTTP client |
| React Hot Toast | Toast notifications |
| React Icons | Icon library |
| Vite | Build tool & dev server |

## License

This project is open source and available under the [MIT License](LICENSE).
