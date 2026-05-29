from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import init_db
from app.routers import auth_router, profile_router, resume_router, jd_router, template_router, generate_router, parse_router, apikey_router

app = FastAPI(title="AI Resume Builder", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174", "http://localhost:5175"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register all routers
app.include_router(auth_router.router, prefix="/api")
app.include_router(profile_router.router, prefix="/api")
app.include_router(resume_router.router, prefix="/api")
app.include_router(jd_router.router, prefix="/api")
app.include_router(template_router.router, prefix="/api")
app.include_router(generate_router.router, prefix="/api")
app.include_router(parse_router.router, prefix="/api")
app.include_router(apikey_router.router, prefix="/api")


@app.on_event("startup")
def startup():
    init_db()


@app.get("/health")
def health():
    return {"status": "ok"}
