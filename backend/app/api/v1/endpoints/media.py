import os
import mimetypes
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.config import settings
from app.models.entities import Track

router = APIRouter()
DEFAULT_COVER_PATH = Path(__file__).resolve().parents[3] / "assets" / "default_cover.png"

def send_partial_file(request: Request, path: Path, content_type: str) -> Response:
    """
    HTTP Range (206 Partial Content) destekli dosya akış fonksiyonu.
    Android ExoPlayer / expo-audio seek işlemleri için zorunludur.
    """
    if not path.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Dosya bulunamadı")

    file_size = path.stat().st_size
    range_header = request.headers.get("range")

    if not range_header:
        return FileResponse(
            str(path),
            media_type=content_type,
            headers={"Accept-Ranges": "bytes", "Content-Length": str(file_size)}
        )

    # Range formatı: bytes=start-end
    try:
        bytes_prefix = "bytes="
        if not range_header.startswith(bytes_prefix):
            raise ValueError()

        range_str = range_header[len(bytes_prefix):]
        parts = range_str.split("-")
        start = int(parts[0]) if parts[0] else 0
        end = int(parts[1]) if len(parts) > 1 and parts[1] else file_size - 1

        if start >= file_size or end >= file_size or start > end:
            raise HTTPException(
                status_code=status.HTTP_416_REQUESTED_RANGE_NOT_SATISFIABLE,
                detail="Geçersiz aralık",
                headers={"Content-Range": f"bytes */{file_size}"}
            )

        content_length = end - start + 1

        def file_iterator():
            with open(path, "rb") as f:
                f.seek(start)
                bytes_left = content_length
                chunk_size = 64 * 1024  # 64 KB chunk
                while bytes_left > 0:
                    read_bytes = min(chunk_size, bytes_left)
                    data = f.read(read_bytes)
                    if not data:
                        break
                    bytes_left -= len(data)
                    yield data

        headers = {
            "Content-Range": f"bytes {start}-{end}/{file_size}",
            "Accept-Ranges": "bytes",
            "Content-Length": str(content_length),
            "Content-Type": content_type,
        }

        return StreamingResponse(
            file_iterator(),
            status_code=status.HTTP_206_PARTIAL_CONTENT,
            headers=headers
        )

    except ValueError:
        return FileResponse(
            str(path),
            media_type=content_type,
            headers={"Accept-Ranges": "bytes"}
        )

@router.get("/media/{track_id}/stream")
def stream_audio(track_id: int, request: Request, db: Session = Depends(get_db)):
    track = db.query(Track).filter(Track.id == track_id).first()
    if not track:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parça bulunamadı")

    file_path = settings.media_path / track.file_path
    mime_type = track.mime_type or "audio/mpeg"
    return send_partial_file(request, file_path, mime_type)

@router.get("/media/{track_id}/cover")
def get_track_cover(track_id: int, db: Session = Depends(get_db)):
    track = db.query(Track).filter(Track.id == track_id).first()
    if not track:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parça bulunamadı")

    if track.cover_path:
        cover_path = settings.media_path / "covers" / track.cover_path
        if cover_path.is_file():
            mime_type = mimetypes.guess_type(str(cover_path))[0] or "image/jpeg"
            return FileResponse(str(cover_path), media_type=mime_type)

    if DEFAULT_COVER_PATH.is_file():
        return FileResponse(str(DEFAULT_COVER_PATH), media_type="image/png")

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Kapak görseli yok")

@router.get("/media/{track_id}/video")
def stream_video(track_id: int, request: Request, db: Session = Depends(get_db)):
    track = db.query(Track).filter(Track.id == track_id).first()
    if not track or not track.has_video or not track.video_path:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bu parçanın klibi/videosu bulunmuyor")

    video_path = settings.media_path / track.video_path
    mime_type = mimetypes.guess_type(str(video_path))[0] or "video/mp4"
    return send_partial_file(request, video_path, mime_type)
