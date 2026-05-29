from fastapi import APIRouter, UploadFile, File
from app.services.resume_parser import parse_resume

router = APIRouter()


@router.post("/parse-resume")
async def parse_resume_endpoint(file: UploadFile = File(...)):
    contents = await file.read()
    result = parse_resume(contents, file.filename)
    return result
