import logging
from typing import Generator
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, Session
from app.core.config import settings

logger = logging.getLogger("music_app.db")

active_db_type = "sqlite"

def create_db_engine(url: str):
    if url.startswith("sqlite"):
        return create_engine(
            url,
            connect_args={"check_same_thread": False},
            echo=False
        )
    else:
        return create_engine(
            url,
            pool_pre_ping=True,
            pool_size=10,
            max_overflow=20,
            echo=False
        )

# Birincil ve ikincil motor seçimi
primary_url = settings.resolved_database_url
postgres_url = settings.POSTGRES_DATABASE_URL

engine = None

if settings.DB_MODE == "postgres" and postgres_url:
    try:
        engine = create_db_engine(postgres_url)
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        active_db_type = "postgres"
        logger.info("Bulut PostgreSQL bağlantısı başarıyla kuruldu.")
    except Exception as e:
        logger.error(f"Bulut PostgreSQL bağlantı hatası: {e}")
        if settings.ENABLE_DB_FALLBACK:
            logger.warning("Bulut veritabanına bağlanılamadı, yerel SQLite'a fallback yapılıyor...")
            engine = create_db_engine(primary_url)
            active_db_type = "sqlite"
        else:
            raise
else:
    # Varsayılan: Yerel SQLite
    try:
        engine = create_db_engine(primary_url)
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        active_db_type = "sqlite"
        logger.info("Birincil veritabanı olarak yerel SQLite devrede.")
    except Exception as e:
        logger.error(f"Yerel SQLite bağlantı hatası: {e}")
        if settings.ENABLE_DB_FALLBACK and postgres_url:
            logger.warning("Yerel SQLite açılamadı, bulut PostgreSQL'e fallback deneniyor...")
            engine = create_db_engine(postgres_url)
            active_db_type = "postgres"
        else:
            raise

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
