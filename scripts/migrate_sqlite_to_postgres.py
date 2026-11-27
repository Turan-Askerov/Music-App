#!/usr/bin/env python3
"""
Yerel SQLite veritabanındaki tüm verileri Bulut PostgreSQL veritabanına aktaran senkronizasyon scripti.
Kullanım:
    python scripts/migrate_sqlite_to_postgres.py
"""

import sys
import os
from pathlib import Path
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

# Proje kökünü sys.path'e ekle
project_root = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(project_root / "backend"))

from app.core.config import settings
from app.models import Base, Track, Playlist, PlaylistItem, Favorite, ListeningHistory

def migrate():
    sqlite_url = settings.DATABASE_URL
    postgres_url = settings.POSTGRES_DATABASE_URL

    if not postgres_url:
        print("[HATA] POSTGRES_DATABASE_URL ayarlanmamış! Lütfen backend/.env dosyasını kontrol edin.")
        sys.exit(1)

    print(f"[*] Kaynak (SQLite): {sqlite_url}")
    print(f"[*] Hedef (PostgreSQL): {postgres_url.split('@')[-1] if '@' in postgres_url else postgres_url}")

    # SQLite motoru
    sqlite_engine = create_engine(sqlite_url, connect_args={"check_same_thread": False})
    SqliteSession = sessionmaker(bind=sqlite_engine)

    # PostgreSQL motoru
    postgres_engine = create_engine(postgres_url, pool_pre_ping=True)
    PgSession = sessionmaker(bind=postgres_engine)

    # PostgreSQL üzerinde tabloların varlığını sağla
    print("[*] Hedef PostgreSQL veritabanında tablolar oluşturuluyor/doğrulanıyor...")
    Base.metadata.create_all(bind=postgres_engine)

    sqlite_db = SqliteSession()
    pg_db = PgSession()

    try:
        # 1. Parçaları aktar
        tracks = sqlite_db.execute(select(Track)).scalars().all()
        print(f"[*] {len(tracks)} parça taşınıyor...")
        for track in tracks:
            # Hedefte var mı kontrol et
            existing = pg_db.execute(select(Track).where(Track.id == track.id)).scalar_one_or_none()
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
                pg_db.add(new_track)
        pg_db.commit()

        # 2. Çalma listelerini aktar
        playlists = sqlite_db.execute(select(Playlist)).scalars().all()
        print(f"[*] {len(playlists)} çalma listesi taşınıyor...")
        for p in playlists:
            existing = pg_db.execute(select(Playlist).where(Playlist.id == p.id)).scalar_one_or_none()
            if not existing:
                new_p = Playlist(
                    id=p.id,
                    name=p.name,
                    description=p.description,
                    cover_path=p.cover_path,
                    created_at=p.created_at,
                    updated_at=p.updated_at
                )
                pg_db.add(new_p)
        pg_db.commit()

        # 3. Çalma listesi öğelerini aktar
        items = sqlite_db.execute(select(PlaylistItem)).scalars().all()
        for item in items:
            existing = pg_db.execute(select(PlaylistItem).where(PlaylistItem.id == item.id)).scalar_one_or_none()
            if not existing:
                new_item = PlaylistItem(
                    id=item.id,
                    playlist_id=item.playlist_id,
                    track_id=item.track_id,
                    order=item.order,
                    added_at=item.added_at
                )
                pg_db.add(new_item)
        pg_db.commit()

        # 4. Favorileri aktar
        favs = sqlite_db.execute(select(Favorite)).scalars().all()
        for f in favs:
            existing = pg_db.execute(select(Favorite).where(Favorite.id == f.id)).scalar_one_or_none()
            if not existing:
                pg_db.add(Favorite(id=f.id, track_id=f.track_id, created_at=f.created_at))
        pg_db.commit()

        print("[BAŞARILI] Yerel SQLite verileri Bulut PostgreSQL'e başarıyla aktarıldı!")

    except Exception as e:
        pg_db.rollback()
        print(f"[HATA] Aktarım sırasında hata oluştu: {e}")
        sys.exit(1)
    finally:
        sqlite_db.close()
        pg_db.close()

if __name__ == "__main__":
    migrate()
