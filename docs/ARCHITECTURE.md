# Architecture — Kişisel Müzik ve Klip Uygulaması

## 1. Mimari hedef

Android-first bir mobil uygulama; tek bir FastAPI backend'i ve PostgreSQL veritabanı üzerinden kişisel katalog, playlist ve kullanıcı verilerini yönetir. Büyük ses/video dosyaları veritabanında tutulmaz; uygun olduğunda Object Storage/CDN üzerinden sunulur.

Başlangıç mimarisi modüler monolith yaklaşımıdır. Mikroservis, Kubernetes, event bus veya ayrı medya mikroservisi ilk sürüm için gerekli değildir.

## 2. Üst seviye bileşenler

```text
                 ANDROID DEVICE
┌──────────────────────────────────────────────┐
│ React Native + Expo + TypeScript              │
│                                              │
│  UI / Expo Router                            │
│       │                                      │
│  Feature Modules                             │
│       ├── Library / Search                   │
│       ├── Playlists / Favorites              │
│       └── Player UI                          │
│                                              │
│  Playback Manager (UI'dan bağımsız)          │
│       ├── Queue / Repeat / Shuffle            │
│       ├── Audio adapter                       │
│       └── Video adapter                       │
│                                              │
│  API client + TanStack Query                 │
│  Secure token storage                        │
└───────────────────┬──────────────────────────┘
                    │ HTTPS / REST
                    ▼
┌──────────────────────────────────────────────┐
│ FastAPI (modular monolith)                   │
│ Auth | Catalog | Playlists | User Data       │
│ Provider adapters | Media authorization      │
└──────────────┬───────────────────┬───────────┘
               │                   │
               ▼                   ▼
      ┌────────────────┐   ┌────────────────────┐
      │ PostgreSQL     │   │ Object Storage     │
      │ Metadata       │   │ Audio / Video      │
      │ Users/Playlists│   │ Signed URLs        │
      └────────────────┘   └─────────┬──────────┘
                                     │ optional CDN
                                     ▼
                                Android player
```

## 3. Mobil uygulama

### Temel teknoloji

- React Native + Expo + TypeScript.
- Expo Router.
- TanStack Query: backend'den gelen sunucu verisi, cache, retry ve invalidation.
- Gerekirse Zustand: global ama geçici UI/playback state.
- `expo-audio`: ilk ses oynatma prototipi.
- `expo-video`: video/klip oynatma prototipi.
- `expo-secure-store`: mobil kimlik bilgileri/token gibi hassas küçük değerler.

### Playback Manager

Playback Manager ekran bileşenlerinden bağımsız bir katman olmalıdır. Player ekranı kapanınca ses motoru yok edilmemelidir.

Sorumlulukları:

- Aktif medya ve playback state.
- Queue, next/previous, shuffle, repeat.
- Audio/video modu.
- Oynatma kaynağının seçilmesi.
- Ses/video motoruyla iletişim.
- Android media notification / lock-screen / headset event entegrasyonunun yönlendirilmesi.
- Hata, loading, buffering ve kesinti durumları.

TanStack Query, gerçek zamanlı player state'in ana deposu yapılmamalıdır. Oynatma konumu gibi sık değişen state API'ye her saniye yazılmamalıdır. Dinleme geçmişi için anlamlı olaylar (ör. play başladı, tamamlandı, kullanıcı atladı) kontrollü gönderilebilir.

### Medya motoru kararı

İlk aşama `expo-audio` + `expo-video` ile gerçek Android cihazda prototip oluşturmaktır. Bu kesin/geri dönülmez karar değildir.

Test edilmesi gerekenler:

- Ekran kilitliyken devam.
- Uygulama arka plandayken devam.
- Android medya bildirimi ve kontrol düğmeleri.
- Bluetooth kulaklık ve sistem ses odağı.
- Uygulama ekranları arası geçiş.
- Kuyrukta parça geçişi.
- Uzun süreli playback ve ağ kopması.
- Uygulama process/lifecycle davranışı.

Bu gereksinimler Expo paketleriyle güvenilir biçimde karşılanamazsa Media3 tabanlı native Android modülü veya uyumlu bir React Native oynatıcı kütüphanesi değerlendirilecektir. Alternatif seçmeden önce Expo SDK ve native modül uyumluluğu, bakım durumu ve gerçek cihaz davranışı doğrulanmalıdır.

Expo Go, native background playback doğrulaması için yeterli kabul edilmemelidir; development build kullanılmalıdır.

## 4. Backend

### Teknoloji

- Python + FastAPI.
- Pydantic request/response şemaları.
- SQLAlchemy 2.x.
- Alembic.
- PostgreSQL.
- pytest.

### Katmanlar

```text
backend/
  app/
    main.py
    api/v1/              # HTTP router'lar
    schemas/             # Pydantic DTO'lar
    models/              # SQLAlchemy modelleri
    services/            # iş kuralları
    repositories/        # DB sorguları
    providers/            # müzik kaynağı adapter'ları
    media/                # signed URL / media authorization
    core/                 # config, security, logging
    db/                   # engine, session, base
  alembic/
  tests/
```

Katmanların sınırlarını koru:

- Router HTTP ve dependency wiring ile sınırlı kalır.
- Schema dış dünyadan gelen/giden veriyi doğrular.
- Service iş kurallarını uygular.
- Repository veritabanı erişimini kapsüller.
- Provider adapter dış kaynak API'sini normalize eder.

İlk sürümde mikroservis yoktur. Tek deploy edilebilir FastAPI uygulaması yeterlidir.

### API kuralları

- Base path: `/api/v1`.
- Kaynak odaklı REST endpoint'leri.
- OpenAPI şeması API sözleşmesinin kaynağıdır.
- Mobil istemci backend response tiplerini kopyala-yapıştırla çoğaltmamalı; mümkün olduğunda OpenAPI'den TypeScript client/type üretimi değerlendirilmelidir.
- Pagination, filtreleme ve sıralama baştan düşünülmelidir.
- İstek/yanıt şemaları ve hata durumları dokümante edilmelidir.

Olası ilk endpoint grupları (isimler tasarım sırasında netleştirilebilir):

```text
/api/v1/auth/...
/api/v1/me
/api/v1/tracks
/api/v1/tracks/{track_id}
/api/v1/artists
/api/v1/albums
/api/v1/playlists
/api/v1/playlists/{playlist_id}
/api/v1/favorites
/api/v1/listening-events
/api/v1/media/{media_asset_id}/access
```

Medya access endpoint'i dosyanın kendisini taşımak yerine kısa ömürlü yetkili URL veya uygun kaynak bilgisi döndürür.

## 5. PostgreSQL veri modeli — kavramsal taslak

Bu liste son şema değildir; gerçek migration üretmeden önce ilişki, cardinality, unique constraint ve silme davranışları tasarlanmalıdır.

- `users`: ilk aşamada tek uygulama sahibi; ileride çoklu kullanıcıya genişleme ihtimali.
- `artists`: sanatçı metadata'sı.
- `albums`: albüm metadata'sı; artist ilişkisi.
- `tracks`: parça metadata'sı, duration_ms, title vb.
- `track_artists`: iş birlikleri için many-to-many ilişki.
- `media_assets`: audio veya video varlığı; track ile ilişki, MIME type, codec, duration, storage/provider bilgisi, lisans referansı, stream/download hakları.
- `playlists`: kullanıcı playlist'i.
- `playlist_items`: playlist sırası ve track ilişkisi.
- `favorites`: kullanıcı/track benzersiz ilişkisi.
- `listening_events`: play, complete, skip gibi sınırlı olay geçmişi.
- `providers`: dış katalog veya depolama sağlayıcısı tanımı.

Önemli modelleme ilkeleri:

- Bir `track` birden fazla `media_asset` ile ilişkili olabilir (ör. audio ve official clip).
- Audio ve video dosyaları ayrı hak/lisans ve kaynak taşıyabilir.
- `media_assets` içinde doğrudan büyük dosya byte'ları tutulmaz; storage key veya provider reference tutulur.
- Süreleri milisaniye olarak integer saklamak uygundur.
- Kullanıcıya ait kaynaklar backend'de ownership kontrolüyle sınırlandırılmalıdır.
- Silme davranışları ve foreign key `ON DELETE` politikaları açıkça belirlenmelidir.

## 6. Medya depolama ve dağıtım

- PostgreSQL yalnızca metadata, kullanıcı, playlist, asset kaydı ve ilişkileri tutar.
- Büyük audio/video dosyaları S3 uyumlu Object Storage'da tutulabilir.
- CDN yalnızca gerçek ihtiyaç ve maliyet değerlendirmesinden sonra eklenir.
- FastAPI dosya akışının proxy'si olmak zorunda değildir; erişim yetkisini doğrulayıp kısa ömürlü signed URL üretebilir.
- Storage/CDN tarafında HTTP Range/seek desteği test edilmelidir.
- Upload gerekiyorsa imzalı upload URL veya sınırlı upload endpoint'i düşünülmelidir.
- MIME type, dosya boyutu, içerik doğrulama ve kullanıcı kotası kontrol edilmelidir.
- Public URL ancak hak ve gizlilik bakımından uygun dosyalar için kullanılmalıdır.

## 7. Kimlik doğrulama ve güvenlik

Tek kullanıcıya özel kullanım hedeflense bile uzaktaki FastAPI sunucusu internete açıksa API korumasız bırakılmamalıdır.

- Public registration ilk sürümde kapalı.
- Tek sahip için manuel provision veya kontrollü hesap oluşturma.
- HTTPS zorunlu.
- Parolalar uygun password hashing algoritmasıyla hash'lenir; düz metin asla saklanmaz.
- Token/session tasarımı backend tarafından yönetilir; mobil hassas token SecureStore gibi korumalı depoda tutulur.
- Web istemcisi ileride eklenirse token saklama ve CSRF tasarımı ayrı değerlendirilir; mobil ve web aynı storage yaklaşımını kullanmak zorunda değildir.
- Backend her istekte kullanıcının kayda erişim hakkını doğrular.
- DB portu herkese açılmaz; yalnızca uygulama sunucusu veya güvenli private network erişir.
- Secret'lar server-side environment/secrets manager içindedir.
- Loglarda token, parola veya signed URL gibi hassas değerler yazılmaz.

## 8. Web istemcisi (sonraki aşama)

Web ilk MVP'nin parçası değildir. İhtiyaç oluşursa ayrı bir Next.js + TypeScript frontend olarak geliştirilebilir. Mevcut FastAPI backend'i ve OpenAPI sözleşmesini kullanır. Web için ikinci backend veya kopya iş mantığı oluşturulmaz.

## 9. Test stratejisi

Backend:

- pytest unit tests.
- API integration tests.
- PostgreSQL migration testleri.
- Authentication/authorization testleri.
- Kullanıcılar arası veri izolasyonu testleri (çoklu kullanıcıya geçilirse zorunlu).

Mobil:

- TypeScript check ve lint.
- Playback Manager unit tests (mümkün olan kapsamda).
- Gerçek Android cihazda manuel test.
- Background playback, media notification, headset, interruptions, screen lock, app resume ve network failure testleri.

Sistem:

- Signed URL süresi dolduğunda davranış.
- HTTP Range ve seek.
- İnternet yokken hata/queue davranışı.
- Veri yedekleme ve geri yükleme.

## 10. Deployment ilkeleri

- Development ve production ortamları ayrıdır.
- Ücretsiz/ucuz hosting seçimi gerçek limit ve kullanım şartları görülmeden kesinleştirilmez.
- Production DB için otomatik backup ve restore testi gerekir.
- HTTPS ve secret yönetimi zorunludur.
- Deployment ve migration adımları belgelenir.
- İlk geliştirme aşamasında yerel backend + yerel/test PostgreSQL kullanılabilir; gerçek bulut hizmetine erken bağlanmak zorunlu değildir.
