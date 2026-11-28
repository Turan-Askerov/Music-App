from fastapi import APIRouter
from app.api.v1.endpoints import health, tracks, upload, media, playlists, home

api_router = APIRouter()

api_router.include_router(health.router, tags=["Health"])
api_router.include_router(home.router, tags=["Home"])
api_router.include_router(upload.router, tags=["Upload"])
api_router.include_router(tracks.router, tags=["Tracks"])
api_router.include_router(media.router, tags=["Media"])
api_router.include_router(playlists.router, tags=["Playlists"])
