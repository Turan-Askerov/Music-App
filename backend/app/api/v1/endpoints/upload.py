import shutil
import uuid
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.config import settings
from app.models.entities import Track
from app.schemas.track import TrackResponse
from app.services.metadata_extractor import extract_audio_metadata

router = APIRouter()

ALLOWED_AUDIO_EXTENSIONS = {".mp3", ".m4a", ".flac", ".wav", ".ogg"}
ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".webm", ".mkv"}

def build_track_response(track: Track) -> TrackResponse:
    base_api = settings.API_V1_STR
    return TrackResponse(
        id=track.id,
        title=track.title,
        artist=track.artist,
        album=track.album,
        year=track.year,
        genre=track.genre,
        mood=track.mood,
        duration_seconds=track.duration_seconds,
        file_size_bytes=track.file_size_bytes,
        mime_type=track.mime_type,
        youtube_id=track.youtube_id,
        cover_url=f"{base_api}/media/{track.id}/cover" if track.cover_path else None,
        stream_url=f"{base_api}/media/{track.id}/stream",
        has_video=track.has_video,
        video_url=f"{base_api}/media/{track.id}/video" if track.has_video else None,
        play_count=track.play_count,
        is_liked=track.is_liked,
        created_at=track.created_at,
        updated_at=track.updated_at
    )

@router.post("/tracks/upload", response_model=TrackResponse, status_code=status.HTTP_201_CREATED)
async def upload_track(
    file: UploadFile = File(..., description="Yüklenecek ses dosyası (.mp3, .m4a, .flac vb.)"),
    title: Optional[str] = Form(None),
    artist: Optional[str] = Form(None),
    album: Optional[str] = Form(None),
    year: Optional[int] = Form(None),
    genre: Optional[str] = Form(None),
    mood: Optional[str] = Form(None, description="Sad, Relax, Energise, Sleep, Feel good vb."),
    youtube_id: Optional[str] = Form(None),
    cover_file: Optional[UploadFile] = File(None, description="Opsiyonel harici kapak görseli"),
    video_file: Optional[UploadFile] = File(None, description="Opsiyonel klip/video dosyası"),
    db: Session = Depends(get_db)
):
    """
    Bilgisayardan tekil ses dosyası yükleme ve veritabanına kaydetme.
    ID3 etiketleri ve kapak görseli otomatik olarak okunur.
    """
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_AUDIO_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Desteklenmeyen ses formatı: {ext}. Desteklenenler: {', '.join(ALLOWED_AUDIO_EXTENSIONS)}"
        )

    # Benzersiz dosya adı oluştur ve audio/ dizinine kaydet
    safe_filename = f"{uuid.uuid4().hex[:16]}{ext}"
    target_path = settings.media_path / "audio" / safe_filename

    with open(target_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    file_size = target_path.stat().st_size

    # Dosyadan metadata çıkar
    extracted = extract_audio_metadata(target_path, original_filename=file.filename)

    # Kullanıcı elle girdiyse öncelik ver, yoksa otomatik çıkanı kullan
    final_title = title.strip() if title else extracted["title"]
    final_artist = artist.strip() if artist else extracted["artist"]
    final_album = album.strip() if album else extracted["album"]
    final_year = year if year is not None else extracted["year"]
    final_genre = genre.strip() if genre else extracted["genre"]
    final_duration = extracted["duration_seconds"]
    final_cover_path = extracted["cover_filename"]

    # Kullanıcı ayrı bir kapak yüklediyse onu kullan
    if cover_file and cover_file.filename:
        cover_ext = Path(cover_file.filename).suffix.lower()
        if cover_ext in {".jpg", ".jpeg", ".png", ".webp"}:
            cover_name = f"cover_{uuid.uuid4().hex[:12]}{cover_ext}"
            cover_target = settings.media_path / "covers" / cover_name
            with open(cover_target, "wb") as buf:
                shutil.copyfileobj(cover_file.file, buf)
            final_cover_path = cover_name

    # Video/Klip dosyası yüklendiyse kaydet
    has_video = False
    video_filename = None
    if video_file and video_file.filename:
        v_ext = Path(video_file.filename).suffix.lower()
        if v_ext in ALLOWED_VIDEO_EXTENSIONS:
            video_filename = f"video_{uuid.uuid4().hex[:12]}{v_ext}"
            video_target = settings.media_path / "videos" / video_filename
            with open(video_target, "wb") as v_buf:
                shutil.copyfileobj(video_file.file, v_buf)
            has_video = True

    # Veritabanına kaydet
    track = Track(
        title=final_title,
        artist=final_artist,
        album=final_album,
        year=final_year,
        genre=final_genre,
        mood=mood.strip() if mood else None,
        duration_seconds=final_duration,
        file_path=f"audio/{safe_filename}",
        file_size_bytes=file_size,
        mime_type=file.content_type or "audio/mpeg",
        cover_path=final_cover_path,
        has_video=has_video,
        video_path=f"videos/{video_filename}" if video_filename else None,
        youtube_id=youtube_id.strip() if youtube_id else None,
    )

    db.add(track)
    db.commit()
    db.refresh(track)

    return build_track_response(track)

@router.post("/tracks/upload-batch", response_model=list[TrackResponse], status_code=status.HTTP_201_CREATED)
async def upload_batch_tracks(
    files: list[UploadFile] = File(..., description="Toplu yüklenecek ses dosyaları"),
    db: Session = Depends(get_db)
):
    """
    Bilgisayardan seçilen birden fazla ses dosyasını tek seferde yükler.
    Tüm metadata ve albüm kapakları otomatik olarak etiketlerden ayıklanır.
    """
    created_tracks = []

    for file in files:
        ext = Path(file.filename or "").suffix.lower()
        if ext not in ALLOWED_AUDIO_EXTENSIONS:
            continue

        safe_filename = f"{uuid.uuid4().hex[:16]}{ext}"
        target_path = settings.media_path / "audio" / safe_filename

        with open(target_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        file_size = target_path.stat().st_size
        extracted = extract_audio_metadata(target_path)

        track = Track(
            title=extracted["title"],
            artist=extracted["artist"],
            album=extracted["album"],
            year=extracted["year"],
            genre=extracted["genre"],
            duration_seconds=extracted["duration_seconds"],
            file_path=f"audio/{safe_filename}",
            file_size_bytes=file_size,
            mime_type=file.content_type or "audio/mpeg",
            cover_path=extracted["cover_filename"],
        )
        db.add(track)
        created_tracks.append(track)

    db.commit()
    for track in created_tracks:
        db.refresh(track)

    return [build_track_response(t) for t in created_tracks]
