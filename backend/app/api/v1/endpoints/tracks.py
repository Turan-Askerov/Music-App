from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, desc, asc
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.config import settings
from app.models.entities import Track, ListeningHistory
from app.schemas.track import TrackResponse, TrackListResponse, TrackUpdate
from app.api.v1.endpoints.upload import build_track_response

router = APIRouter()

@router.get("/tracks", response_model=TrackListResponse)
def list_tracks(
    q: Optional[str] = Query(None, description="Başlık veya sanatçıya göre arama"),
    mood: Optional[str] = Query(None, description="Ruh hali filtresi (Sad, Relax, Energise, Feel good vb.)"),
    genre: Optional[str] = Query(None, description="Tür filtresi"),
    liked: Optional[bool] = Query(None, description="Sadece beğenilenler"),
    has_video: Optional[bool] = Query(None, description="Sadece video/klibi olanlar"),
    sort_by: str = Query("created_at", description="Sıralama alanı (created_at, title, artist, play_count)"),
    order: str = Query("desc", description="asc veya desc"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db)
):
    query = db.query(Track)

    if q:
        search_pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Track.title.ilike(search_pattern),
                Track.artist.ilike(search_pattern),
                Track.album.ilike(search_pattern)
            )
        )

    if mood:
        query = query.filter(Track.mood.ilike(f"%{mood.strip()}%"))

    if genre:
        query = query.filter(Track.genre.ilike(f"%{genre.strip()}%"))

    if liked is not None:
        query = query.filter(Track.is_liked == liked)

    if has_video is not None:
        query = query.filter(Track.has_video == has_video)

    total = query.count()

    # Sıralama
    sort_column = getattr(Track, sort_by, Track.created_at)
    if order.lower() == "desc":
        query = query.order_by(desc(sort_column))
    else:
        query = query.order_by(asc(sort_column))

    tracks = query.offset(skip).limit(limit).all()

    return TrackListResponse(
        total=total,
        items=[build_track_response(t) for t in tracks]
    )

@router.get("/tracks/{track_id}", response_model=TrackResponse)
def get_track(track_id: int, db: Session = Depends(get_db)):
    track = db.query(Track).filter(Track.id == track_id).first()
    if not track:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parça bulunamadı")
    return build_track_response(track)

@router.post("/tracks/{track_id}/like", response_model=TrackResponse)
def toggle_like_track(track_id: int, db: Session = Depends(get_db)):
    track = db.query(Track).filter(Track.id == track_id).first()
    if not track:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parça bulunamadı")
    
    track.is_liked = not track.is_liked
    db.commit()
    db.refresh(track)
    return build_track_response(track)

@router.post("/tracks/{track_id}/play")
def record_track_play(track_id: int, duration_played: float = 0.0, db: Session = Depends(get_db)):
    track = db.query(Track).filter(Track.id == track_id).first()
    if not track:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parça bulunamadı")
    
    track.play_count += 1
    history = ListeningHistory(track_id=track.id, duration_played_seconds=duration_played)
    db.add(history)
    db.commit()
    return {"status": "ok", "play_count": track.play_count}

@router.patch("/tracks/{track_id}", response_model=TrackResponse)
def update_track(track_id: int, update_data: TrackUpdate, db: Session = Depends(get_db)):
    track = db.query(Track).filter(Track.id == track_id).first()
    if not track:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parça bulunamadı")

    for field, val in update_data.model_dump(exclude_unset=True).items():
        setattr(track, field, val)

    db.commit()
    db.refresh(track)
    return build_track_response(track)

@router.delete("/tracks/{track_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_track(track_id: int, db: Session = Depends(get_db)):
    track = db.query(Track).filter(Track.id == track_id).first()
    if not track:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parça bulunamadı")

    # Diskteki dosyaları sil
    try:
        audio_file = settings.media_path / track.file_path
        if audio_file.is_file():
            audio_file.unlink()
        if track.cover_path:
            cover_file = settings.media_path / "covers" / track.cover_path
            if cover_file.is_file():
                cover_file.unlink()
        if track.video_path:
            video_file = settings.media_path / track.video_path
            if video_file.is_file():
                video_file.unlink()
    except Exception as e:
        print(f"Dosya silme uyarısı: {e}")

    db.delete(track)
    db.commit()
    return None
