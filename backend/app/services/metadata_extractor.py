import os
import re
import uuid
from pathlib import Path
from typing import Dict, Any, Optional
import mutagen
from mutagen.easyid3 import EasyID3
from mutagen.id3 import ID3, APIC
from mutagen.mp3 import MP3
from mutagen.mp4 import MP4
from mutagen.flac import FLAC
from app.core.config import settings

def parse_filename_fallback(filename_stem: str) -> tuple[str, str]:
    """
    Dosya adından sanatçı ve başlık çıkarır (örn: leberch-flowing-piano-606083 -> Flowing Piano, Leberch)
    """
    cleaned = re.sub(r'-\d{4,}$', '', filename_stem).strip()
    if " - " in cleaned:
        parts = cleaned.split(" - ", 1)
        return parts[1].strip(), parts[0].strip()
    elif "-" in cleaned:
        parts = cleaned.split("-")
        if len(parts) >= 2:
            artist = parts[0].replace("_", " ").title().strip()
            title = " ".join(parts[1:]).replace("_", " ").title().strip()
            return title, artist
    return cleaned.replace("_", " ").replace("-", " ").title().strip(), "Bilinmeyen Sanatçı"

def extract_audio_metadata(file_path: Path, original_filename: Optional[str] = None) -> Dict[str, Any]:
    """
    Ses dosyasından başlık, sanatçı, albüm, yıl, süre ve gömülü kapağı çıkarır.
    """
    stem_to_use = Path(original_filename).stem if original_filename else file_path.stem
    fallback_title, fallback_artist = parse_filename_fallback(stem_to_use)

    metadata: Dict[str, Any] = {
        "title": fallback_title,
        "artist": fallback_artist,
        "album": None,
        "year": None,
        "duration_seconds": 0.0,
        "genre": None,
        "cover_filename": None,
    }

    try:
        audio = mutagen.File(str(file_path))
        if audio is None:
            return metadata

        if hasattr(audio, "info") and hasattr(audio.info, "length"):
            metadata["duration_seconds"] = round(audio.info.length, 2)

        # MP3 etiketleri
        if isinstance(audio, MP3) or file_path.suffix.lower() == ".mp3":
            try:
                easy = EasyID3(str(file_path))
                if "title" in easy:
                    metadata["title"] = easy["title"][0]
                if "artist" in easy:
                    metadata["artist"] = easy["artist"][0]
                if "album" in easy:
                    metadata["album"] = easy["album"][0]
                if "date" in easy:
                    try:
                        metadata["year"] = int(easy["date"][0][:4])
                    except (ValueError, IndexError):
                        pass
                if "genre" in easy:
                    metadata["genre"] = easy["genre"][0]
            except Exception:
                pass

            # Kapak görseli çıkarma
            try:
                id3 = ID3(str(file_path))
                for tag in id3.values():
                    if isinstance(tag, APIC):
                        ext = ".jpg" if "jpeg" in tag.mime.lower() or "jpg" in tag.mime.lower() else ".png"
                        cover_filename = f"cover_{uuid.uuid4().hex[:12]}{ext}"
                        covers_dir = settings.media_path / "covers"
                        cover_path = covers_dir / cover_filename
                        with open(cover_path, "wb") as f:
                            f.write(tag.data)
                        metadata["cover_filename"] = cover_filename
                        break
            except Exception:
                pass

        # MP4 / M4A etiketleri
        elif isinstance(audio, MP4) or file_path.suffix.lower() in [".m4a", ".mp4"]:
            tags = audio.tags or {}
            if "\xa9nam" in tags:
                metadata["title"] = str(tags["\xa9nam"][0])
            if "\xa9ART" in tags:
                metadata["artist"] = str(tags["\xa9ART"][0])
            if "\xa9alb" in tags:
                metadata["album"] = str(tags["\xa9alb"][0])
            if "\xa9day" in tags:
                try:
                    metadata["year"] = int(str(tags["\xa9day"][0])[:4])
                except (ValueError, IndexError):
                    pass
            if "covr" in tags and tags["covr"]:
                cover_filename = f"cover_{uuid.uuid4().hex[:12]}.jpg"
                covers_dir = settings.media_path / "covers"
                with open(covers_dir / cover_filename, "wb") as f:
                    f.write(bytes(tags["covr"][0]))
                metadata["cover_filename"] = cover_filename

        # FLAC etiketleri
        elif isinstance(audio, FLAC) or file_path.suffix.lower() == ".flac":
            if "title" in audio:
                metadata["title"] = audio["title"][0]
            if "artist" in audio:
                metadata["artist"] = audio["artist"][0]
            if "album" in audio:
                metadata["album"] = audio["album"][0]
            if "date" in audio:
                try:
                    metadata["year"] = int(audio["date"][0][:4])
                except (ValueError, IndexError):
                    pass
            if audio.pictures:
                cover_filename = f"cover_{uuid.uuid4().hex[:12]}.jpg"
                covers_dir = settings.media_path / "covers"
                with open(covers_dir / cover_filename, "wb") as f:
                    f.write(audio.pictures[0].data)
                metadata["cover_filename"] = cover_filename

    except Exception as e:
        print(f"Metadata okuma hatası ({file_path}): {e}")

    return metadata
