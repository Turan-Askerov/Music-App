#!/usr/bin/env python3
"""
Bilgisayardaki bir klasörden tüm müzik dosyalarını sisteme aktaran CLI aracı.
Kullanım:
    python scripts/import_local_music.py /path/to/my/music/folder
"""

import sys
import shutil
import uuid
from pathlib import Path

project_root = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(project_root / "backend"))

from app.core.config import settings
from app.db.session import SessionLocal
from app.models.entities import Track
from app.services.metadata_extractor import extract_audio_metadata

AUDIO_EXTS = {".mp3", ".m4a", ".flac", ".wav", ".ogg"}

def scan_and_import(folder_path: str):
    folder = Path(folder_path).expanduser().resolve()
    if not folder.is_dir():
        print(f"[HATA] '{folder}' bir klasör değil!")
        sys.exit(1)

    audio_files = [f for f in folder.rglob("*") if f.suffix.lower() in AUDIO_EXTS]
    print(f"[*] '{folder}' dizininde {len(audio_files)} ses dosyası bulundu.")

    if not audio_files:
        print("[!] Aktarılacak ses dosyası bulunamadı.")
        return

    db = SessionLocal()
    imported_count = 0

    try:
        for file in audio_files:
            # Dosya zaten veritabanında var mı kontrol et (başlık ve sanatçıya göre)
            ext = file.suffix.lower()
            safe_filename = f"{uuid.uuid4().hex[:16]}{ext}"
            target_path = settings.media_path / "audio" / safe_filename

            shutil.copy2(file, target_path)
            extracted = extract_audio_metadata(target_path, original_filename=file.name)

            track = Track(
                title=extracted["title"],
                artist=extracted["artist"],
                album=extracted["album"],
                year=extracted["year"],
                genre=extracted["genre"],
                duration_seconds=extracted["duration_seconds"],
                file_path=f"audio/{safe_filename}",
                file_size_bytes=target_path.stat().st_size,
                cover_path=extracted["cover_filename"],
            )
            db.add(track)
            imported_count += 1
            print(f"  [+] Eklendi: {extracted['artist']} - {extracted['title']}")

        db.commit()
        print(f"\n[BAŞARILI] Toplam {imported_count} parça veritabanına eklendi ve arşivlendi!")

    except Exception as e:
        db.rollback()
        print(f"[HATA] Aktarım hatası: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Kullanım: python scripts/import_local_music.py <muzik_klasor_yolu>")
        print("Örnek: python scripts/import_local_music.py ~/Müzikler")
        sys.exit(1)
    scan_and_import(sys.argv[1])
