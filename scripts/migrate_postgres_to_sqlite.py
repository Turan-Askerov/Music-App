#!/usr/bin/env python3
"""
Bulut PostgreSQL veritabanındaki verileri yerel SQLite veritabanına aktaran senkronizasyon scripti.
Kullanım:
    python scripts/migrate_postgres_to_sqlite.py
"""

import sys
from pathlib import Path
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

project_root = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(project_root / "backend"))

from app.core.config import settings
from app.models import Base, Track, Playlist, PlaylistItem, Favorite

def migrate():
    sqlite_url = settings.DATABASE_URL
    postgres_url = settings.POSTGRES_DATABASE_URL

    if not postgres_url:
        print("[HATA] POSTGRES_DATABASE_URL ayarlanmamış! Lütfen backend/.env dosyasını kontrol edin.")
        sys.exit(1)

    print(f"[*] Kaynak (PostgreSQL): {postgres_url.split('@')[-1] if '@' in postgres_url else postgres_url}")
    print(f"[*] Hedef (SQLite): {sqlite_url}")

    pg_engine = create_engine(postgres_url, pool_pre_ping=True)
    PgSession = sessionmaker(bind=pg_engine)

    sqlite_engine = create_engine(sqlite_url, connect_args={"check_same_thread": False})
    SqliteSession = sessionmaker(bind=sqlite_engine)

    Base.metadata.create_all(bind=sqlite_engine)

    pg_db = PgSession()
    sqlite_db = SqliteSession()

    try:
        tracks = pg_db.execute(select(Track)).scalars().all()
        print(f"[*] {len(tracks)} parça PostgreSQL'den SQLite'a aktarılıyor...")
        for track in tracks:
            existing = sqlite_db.execute(select(Track).where(Track.id == track.id)).scalar_one_or_none()
            if not existing:
                new_track = Track(
                    id=track.id,
                    title=track.title,
                    artist=track.artist,
                    album=track.album,
                    year=track.year,
                    duration_seconds=track.duration_seconds,
                    genre=track.genre,
                    mood=track.mood,
                    file_path=track.file_path,
                    file_size_bytes=track.file_size_bytes,
                    mime_type=track.mime_type,
                    cover_path=track.cover_path,
                    has_video=track.has_video,
                    video_path=track.video_path,
                    youtube_id=track.youtube_id,
                    play_count=track.play_count,
                    is_liked=track.is_liked,
                    created_at=track.created_at,
                    updated_at=track.updated_at
                )
                sqlite_db.add(new_track)
        sqlite_db.commit()

        playlists = pg_db.execute(select(Playlist)).scalars().all()
        print(f"[*] {len(playlists)} çalma listesi aktarılıyor...")
        for p in playlists:
            existing = sqlite_db.execute(select(Playlist).where(Playlist.id == p.id)).scalar_one_or_none()
            if not existing:
                sqlite_db.add(Playlist(
                    id=p.id,
                    name=p.name,
                    description=p.description,
                    cover_path=p.cover_path,
                    created_at=p.created_at,
                    updated_at=p.updated_at
                ))
        sqlite_db.commit()

        items = pg_db.execute(select(PlaylistItem)).scalars().all()
        for item in items:
            existing = sqlite_db.execute(select(PlaylistItem).where(PlaylistItem.id == item.id)).scalar_one_or_none()
            if not existing:
                sqlite_db.add(PlaylistItem(
                    id=item.id,
                    playlist_id=item.playlist_id,
                    track_id=item.track_id,
                    order=item.order,
                    added_at=item.added_at
                ))
        sqlite_db.commit()

        favs = pg_db.execute(select(Favorite)).scalars().all()
        for f in favs:
            existing = sqlite_db.execute(select(Favorite).where(Favorite.id == f.id)).scalar_one_or_none()
            if not existing:
                sqlite_db.add(Favorite(id=f.id, track_id=f.track_id, created_at=f.created_at))
        sqlite_db.commit()

        print("[BAŞARILI] Bulut PostgreSQL verileri yerel SQLite'a başarıyla kopyalandı!")

    except Exception as e:
        sqlite_db.rollback()
        print(f"[HATA] Aktarım hatası: {e}")
        sys.exit(1)
    finally:
        pg_db.close()
        sqlite_db.close()

if __name__ == "__main__":
    migrate()
