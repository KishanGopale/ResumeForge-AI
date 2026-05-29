from fastapi import APIRouter, Depends
from app.database import get_db
from app.routers.auth_router import get_current_user

router = APIRouter()


@router.get("/templates")
def get_templates(user: dict = Depends(get_current_user)):
    db = get_db()
    c = db.cursor()
    c.execute("SELECT * FROM templates WHERE is_active = 1")
    rows = [dict(r) for r in c.fetchall()]
    db.close()
    return rows
