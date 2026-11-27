#!/usr/bin/env python3
"""
Veritabanındaki tabloları ve parçaları terminalde listeleyen yardımcı araç.
Kullanım:
    ./backend/venv/bin/python scripts/show_db.py
"""

import sys
from pathlib import Path

project_root = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(project_root / "backend"))

from app.db.session import SessionLocal, active_db_type
from app.models.entities import Track, Playlist

def show_database():
    db = SessionLocal()
    try:
        print("=" * 60)
        print(f"  VERİTABANI DURUMU (Aktif: {active_db_type.upper()})")
        print("=" * 60)

        tracks = db.query(Track).all()
        print(f"\n🎵 Toplam Parça Sayısı: {len(tracks)}")
        if tracks:
            print("-" * 60)
            print(f"{'ID':<4} | {'Başlık':<25} | {'Sanatçı':<20} | {'Mood':<8}")
            print("-" * 60)
            for t in tracks:
                mood_str = t.mood or "-"
                print(f"{t.id:<4} | {t.title[:25]:<25} | {t.artist[:20]:<20} | {mood_str:<8}")
            print("-" * 60)

        playlists = db.query(Playlist).all()
        print(f"\n📂 Toplam Çalma Listesi: {len(playlists)}")
        for p in playlists:
            print(f"  - [{p.id}] {p.name} ({len(p.items)} parça)")

        print("\n" + "=" * 60)
    finally:
        db.close()

if __name__ == "__main__":
    show_database()
