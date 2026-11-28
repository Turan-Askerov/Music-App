from pydantic import BaseModel
from app.schemas.track import TrackResponse
from app.schemas.playlist import PlaylistResponse


class HomeResponse(BaseModel):
    mood: str | None = None
    total_tracks: int
    liked_count: int
    speed_dial: list[TrackResponse]
    forgotten_favourites: list[TrackResponse]
    quick_picks: list[TrackResponse]
    playlists: list[PlaylistResponse]
