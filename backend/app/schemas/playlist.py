from datetime import datetime
from pydantic import BaseModel, ConfigDict
from app.schemas.track import TrackResponse

class PlaylistBase(BaseModel):
    name: str
    description: str | None = None

class PlaylistCreate(PlaylistBase):
    pass

class PlaylistUpdate(BaseModel):
    name: str | None = None
    description: str | None = None

class PlaylistItemAdd(BaseModel):
    track_id: int

class PlaylistResponse(PlaylistBase):
    id: int
    cover_url: str | None = None
    track_count: int = 0
    created_at: datetime
    updated_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)

class PlaylistDetailResponse(PlaylistResponse):
    tracks: list[TrackResponse] = []
