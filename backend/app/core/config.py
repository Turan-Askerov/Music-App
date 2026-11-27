from typing import Literal
from pydantic_settings import BaseSettings, SettingsConfigDict
from pathlib import Path

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    PROJECT_NAME: str = "Music App Backend"
    API_V1_STR: str = "/api/v1"

    # Veritabanı yapılandırması
    DATABASE_URL: str = "sqlite:///./music_app.db"
    POSTGRES_DATABASE_URL: str = ""
    DB_MODE: Literal["sqlite", "postgres", "auto_fallback"] = "auto_fallback"
    ENABLE_DB_FALLBACK: bool = True

    # Medya dosyaları dizini
    MEDIA_DIR: str = "../media"
    MAX_UPLOAD_SIZE_MB: int = 150

    @property
    def media_path(self) -> Path:
        base = Path(__file__).resolve().parent.parent.parent
        resolved = (base / self.MEDIA_DIR).resolve()
        resolved.mkdir(parents=True, exist_ok=True)
        (resolved / "audio").mkdir(parents=True, exist_ok=True)
        (resolved / "covers").mkdir(parents=True, exist_ok=True)
        (resolved / "videos").mkdir(parents=True, exist_ok=True)
        return resolved

    @property
    def resolved_database_url(self) -> str:
        if self.DATABASE_URL.startswith("sqlite:///."):
            backend_dir = Path(__file__).resolve().parent.parent.parent
            # sqlite:///./music_app.db -> music_app.db
            db_name = self.DATABASE_URL.split("///.")[-1].lstrip("/\\")
            absolute_db = (backend_dir / db_name).resolve()
            return f"sqlite:///{absolute_db}"
        return self.DATABASE_URL

settings = Settings()
