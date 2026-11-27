from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.db.session import get_db, active_db_type
from app.core.config import settings
from app.models.entities import Track

router = APIRouter()

@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    db_ok = False
    track_count = 0
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
        track_count = db.query(Track).count()
    except Exception as e:
        error_msg = str(e)
    else:
        error_msg = None

    return {
        "status": "healthy" if db_ok else "unhealthy",
        "active_database": active_db_type,
        "database_connected": db_ok,
        "total_tracks": track_count,
        "db_mode": settings.DB_MODE,
        "fallback_enabled": settings.ENABLE_DB_FALLBACK,
        "error": error_msg
    }
