# Music App (Kişisel Müzik & Klip Uygulaması)

Bu proje, Android telefon için geliştirilen, kişiselleştirilebilir arayüze ve çift veritabanı (SQLite + PostgreSQL) desteğine sahip kişisel bir müzik ve klip oynatıcı uygulamasıdır.

## Proje Yapısı

├── backend/            # FastAPI + SQLAlchemy 2.x + Alembic REST API
├── mobile/             # React Native + Expo + TypeScript (Android APK)
├── web-prototype/      # Vite + React Figma arayüz prototipi (Referans UI)
├── docs/               # Mimari, kararlar, ürün özeti ve yol haritası
├── media/              # Müzik, kapak ve video dosyalarının yerel depolama alanı
│   ├── audio/
│   ├── covers/
│   └── videos/
└── scripts/            # SQLite <-> PostgreSQL senkronizasyon ve göç scriptleri

## Hızlı Başlangıç

### Tek Komutla Başlatma (Backend + Web + Expo Birlikte)

```bash
./start.sh
```

- **Backend API:** `http://localhost:8001` (Dokümantasyon: `http://localhost:8001/docs`)
- **Web Arayüzü (Hızlı Bakış):** `http://localhost:8080`
- **Expo Mobil:** `http://localhost:8082`

#### Özel Çalıştırma Seçenekleri

- Yalnızca Web: `./start.sh --web`
- Yalnızca Backend: `./start.sh --backend`
- Yalnızca Mobil: `./start.sh --mobile`
- Backend + Web (Mobil olmadan): `./start.sh --no-mobile`
- Backend + Mobil (Web olmadan): `./start.sh --no-web`

---

### Manuel / Ayrı Ayrı Kurulum

#### 1. Backend Kurulumu

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
```

#### 2. Mobil Uygulama (Expo)

```bash
cd mobile
npm install
npx expo start
```

#### 3. Web Arayüz Prototipi (Referans)

```bash
cd web-prototype
npm install
npm run dev
```
