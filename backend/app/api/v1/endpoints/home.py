from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc, asc
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.entities import Track, Playlist
from app.schemas.home import HomeResponse
from app.schemas.playlist import PlaylistResponse
from app.api.v1.endpoints.upload import build_track_response

router = APIRouter()


@router.get("/home", response_model=HomeResponse)
def get_home_feed(
    mood: Optional[str] = Query(None, description="Opsiyonel ruh hali filtresi"),
    db: Session = Depends(get_db),
):
    """Ana sayfa bölümlerini (Speed dial, Tekrar Dinle, Hızlı Seçimler, Playlistler) döndürür."""
    base_query = db.query(Track)
    if mood:
        base_query = base_query.filter(Track.mood.ilike(f"%{mood.strip()}%"))

    total_tracks = base_query.count()
    liked_count = base_query.filter(Track.is_liked.is_(True)).count()

    # Speed dial: önce beğenilen ve çok çalınan parçalar, ardından en yeniler (en fazla 9)
    speed_dial_rows = (
        base_query.order_by(
            desc(Track.is_liked),
            desc(Track.play_count),
            desc(Track.created_at),
        )
        .limit(9)
        .all()
    )

    # Tekrar Dinle: daha önce eklenmiş / az çalınan veya beğenilenlerden yatay kartlar (en fazla 10)
    forgotten_rows = (
        base_query.order_by(
            asc(Track.play_count),
            desc(Track.is_liked),
            asc(Track.created_at),
        )
        .limit(10)
        .all()
    )

    # Hızlı Seçimler: en son eklenen parçalar (en fazla 20)
    quick_pick_rows = (
        base_query.order_by(desc(Track.created_at))
        .limit(20)
        .all()
    )

    # Playlist özeti
    playlist_rows = (
        db.query(Playlist)
        .order_by(desc(Playlist.updated_at), desc(Playlist.created_at))
        .limit(10)
        .all()
    )
    playlists = [
        PlaylistResponse(
            id=p.id,
            name=p.name,
            description=p.description,
            cover_url=f"/api/v1/media/playlist/{p.id}/cover" if p.cover_path else None,
            track_count=len(p.items),
            created_at=p.created_at,
            updated_at=p.updated_at,
        )
        for p in playlist_rows
    ]

    return HomeResponse(
        mood=mood,
        total_tracks=total_tracks,
        liked_count=liked_count,
        speed_dial=[build_track_response(t) for t in speed_dial_rows],
        forgotten_favourites=[build_track_response(t) for t in forgotten_rows],
        quick_picks=[build_track_response(t) for t in quick_pick_rows],
        playlists=playlists,
    )
