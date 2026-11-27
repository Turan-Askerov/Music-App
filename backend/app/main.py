from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.v1.api import api_router
from app.db.base import Base
from app.db.session import engine, active_db_type

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Uygulama başlarken tabloların varlığını sağla (Hızlı yerel geliştirme için)
    try:
        Base.metadata.create_all(bind=engine)
        print(f"[{active_db_type.upper()}] Veritabanı tabloları hazır.")
    except Exception as e:
        print(f"Veritabanı başlatma hatası: {e}")
    yield

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# Mobil uygulama ve yerel testler için CORS ayarları
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/")
def root():
    return {
        "app": settings.PROJECT_NAME,
        "docs": "/docs",
        "api_v1": settings.API_V1_STR,
        "active_database": active_db_type
    }
