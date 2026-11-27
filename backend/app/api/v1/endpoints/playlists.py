from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models.entities import Playlist, PlaylistItem, Track
from app.schemas.playlist import (
    PlaylistCreate,
    PlaylistUpdate,
    PlaylistResponse,
    PlaylistDetailResponse,
    PlaylistItemAdd
)
from app.api.v1.endpoints.upload import build_track_response

router = APIRouter()

@router.get("/playlists", response_model=list[PlaylistResponse])
def list_playlists(db: Session = Depends(get_db)):
    playlists = db.query(Playlist).order_by(Playlist.name).all()
    results = []
    for p in playlists:
        track_count = db.query(PlaylistItem).filter(PlaylistItem.playlist_id == p.id).count()
        results.append(PlaylistResponse(
            id=p.id,
            name=p.name,
            description=p.description,
            cover_url=p.cover_path,
            track_count=track_count,
            created_at=p.created_at,
            updated_at=p.updated_at
        ))
    return results

@router.post("/playlists", response_model=PlaylistResponse, status_code=status.HTTP_201_CREATED)
def create_playlist(payload: PlaylistCreate, db: Session = Depends(get_db)):
    playlist = Playlist(name=payload.name, description=payload.description)
    db.add(playlist)
    db.commit()
    db.refresh(playlist)
    return PlaylistResponse(
        id=playlist.id,
        name=playlist.name,
        description=playlist.description,
        cover_url=playlist.cover_path,
        track_count=0,
        created_at=playlist.created_at,
        updated_at=playlist.updated_at
    )

@router.get("/playlists/{playlist_id}", response_model=PlaylistDetailResponse)
def get_playlist(playlist_id: int, db: Session = Depends(get_db)):
    playlist = db.query(Playlist).filter(Playlist.id == playlist_id).first()
    if not playlist:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Çalma listesi bulunamadı")

    items = db.query(PlaylistItem).filter(PlaylistItem.playlist_id == playlist_id).order_by(PlaylistItem.order).all()
    tracks = [build_track_response(item.track) for item in items if item.track]

    return PlaylistDetailResponse(
        id=playlist.id,
        name=playlist.name,
        description=playlist.description,
        cover_url=playlist.cover_path,
        track_count=len(tracks),
        created_at=playlist.created_at,
        updated_at=playlist.updated_at,
        tracks=tracks
    )

@router.post("/playlists/{playlist_id}/tracks", response_model=PlaylistDetailResponse)
def add_track_to_playlist(playlist_id: int, payload: PlaylistItemAdd, db: Session = Depends(get_db)):
    playlist = db.query(Playlist).filter(Playlist.id == playlist_id).first()
    if not playlist:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Çalma listesi bulunamadı")

    track = db.query(Track).filter(Track.id == payload.track_id).first()
    if not track:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parça bulunamadı")

    max_order = db.query(PlaylistItem).filter(PlaylistItem.playlist_id == playlist_id).count()
    item = PlaylistItem(playlist_id=playlist_id, track_id=track.id, order=max_order + 1)
    db.add(item)
    db.commit()

    return get_playlist(playlist_id, db)

@router.delete("/playlists/{playlist_id}/tracks/{track_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_track_from_playlist(playlist_id: int, track_id: int, db: Session = Depends(get_db)):
    item = db.query(PlaylistItem).filter(
        PlaylistItem.playlist_id == playlist_id,
        PlaylistItem.track_id == track_id
    ).first()
    if item:
        db.delete(item)
        db.commit()
    return None

@router.delete("/playlists/{playlist_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_playlist(playlist_id: int, db: Session = Depends(get_db)):
    playlist = db.query(Playlist).filter(Playlist.id == playlist_id).first()
    if not playlist:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Çalma listesi bulunamadı")
    db.delete(playlist)
    db.commit()
    return None
