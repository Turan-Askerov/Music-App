# Architecture Decision Records (ADR)

## ADR-001: Birincil Veritabanı Olarak SQLite ve Bulut PostgreSQL Fallback/Sync Desteği

### Durum

Kullanıcı kişisel müzik arşivini yönetirken sistemin internet bağımlılığı olmadan yerel olarak çalışmasını, hızlı yanıt vermesini ve kolay taşınabilir olmasını istiyor. Aynı zamanda ihtiyaç duyulduğunda bulut tabanlı bir PostgreSQL veritabanına bağlanabilmeli ve yerel SQLite ile bulut PostgreSQL arasında veri göçü/senkronizasyonu yapılabilmelidir.

### Karar

1. **Varsayılan Veritabanı**: Yerel `sqlite:///./music_app.db` birincil/varsayılan veritabanı olarak ayarlandı.
2. **Fallback Mekanizması**: `backend/app/db/session.py` içerisinde veritabanı bağlantısı oluşturulurken birincil SQLite açılamaz veya hata verirse bulut PostgreSQL bağlantısına geçiş desteği sağlandı.
3. **Senkronizasyon/Göç Araçları**: SQLite verilerini PostgreSQL'e, veya PostgreSQL'deki verileri yerel SQLite'a aktarabilen `migrate_sqlite_to_postgres.py` ve `migrate_postgres_to_sqlite.py` scriptleri oluşturulacaktır.
4. **Alembic Uyum**: Alembic yapılandırmasında `render_as_batch=True` kullanılarak SQLite üzerinde ALTER TABLE kısıtlamaları aşılacak ve her iki veritabanı da aynı migration şemalarını çalıştırabilecektir.

### Sonuçlar

- Yerel geliştirme ve offline kullanım sıfır yapılandırmayla anında çalışır.
- Bulut PostgreSQL URL'i girildiğinde tek bir ayarla veya sync scripti ile buluta senkronizasyon sağlanır.

---

## ADR-002: Modüler Monorepo İskele Yapısı

### DUrum

Kullanıcının elinde zengin bir React/Vite prototipi bulunmakta, aynı zamanda Android APK çıktısı alınacak Expo React Native istemcisi ve FastAPI backend'i gerekmektedir.

### KaRar

Proje kökü modüler bölümlere ayrıldı:

- `backend/`: FastAPI + SQLAlchemy + Alembic + SQLite/PostgreSQL
- `mobile/`: Expo React Native mobil istemcisi (APK çıktısı için)
- `web-prototype/`: Mevcut Vite React arayüzü (tasarım ve hızlı test referansı)
- `docs/`: Mimari, gereksinimler, kararlar ve yol haritası
- `media/`: Yerel depolanan müzik dosyaları (`audio/`, `covers/`, `videos/`)
- `scripts/`: Veritabanı göç ve yardımcı yönetim araçları

---

## ADR-003: Bilgisayardan Müzik Yükleme ve Medya Depolama Mimarisi

### durum

Kullanıcı müzik dosyalarını bilgisayarına indirip doğrudan backend üzerinden sisteme aktaracaktır. Müzik dosyaları veritabanına binary olarak konulmamalı, metadata ile dosya ayrımı korunmalıdır.

### karar

1. `backend/app/api/v1/endpoints/upload.py` üzerinde hem tekil hem toplu müzik yükleme endpoint'leri (`POST /api/v1/tracks/upload`) sunulacaktır.
2. Yüklenen dosyalar `media/audio/` dizinine kaydedilecek; `mutagen` kütüphanesi ile ID3 etiketleri (başlık, sanatçı, albüm, süre, varsa gömülü kapak) otomatik okunacaktır.
3. Veritabanına sadece metadata (`Track`, `MediaAsset`) kaydedilecek, dosya yolu ve MIME type ilişkilendirilecektir.
4. Mobil istemci akış (streaming) için `/api/v1/media/{id}/stream` endpoint'i üzerinden HTTP Range (seek) destekli ses akışı alacaktır.

---

## ADR-004: Android APK İçin React Native + Expo ve `expo-audio`

### DuruM

Android telefon için arka planda ses çalabilen, kilit ekranı ve bildirim kontrollerini destekleyen bağımsız bir APK derlemesi gereklidir.

### KaraR

Expo SDK 52+ ile `expo-audio` ve `expo-video` kullanılacaktır. Gerekli Android izinleri (`FOREGROUND_SERVICE`, `WAKE_LOCK`) `app.json` içinde tanımlanarak EAS Build veya yerel APK derleme konfigürasyonu sağlanacaktır.
