# Roadmap — Geliştirme Yol Haritası

Bu yol haritası sıralı ve aşamalıdır. Her aşamanın kabul kriterleri sağlanmadan bir sonraki büyük aşamaya geçme. Öncelik, uygulamanın gerçek Android cihazda güvenilir müzik çalabildiğini erken doğrulamaktır.

## Aşama 0 — Repository ve proje kararları

### İşler

- Git repository oluştur.
- Bu paketteki belgeleri repository köküne yerleştir.
- Antigravity'nin `AGENTS.md` dosyasını keşfettiğini doğrula.
- Expo, Python ve PostgreSQL geliştirme ortamını planla.
- Kullanılacak sürümlerin güncelliğini resmî dokümantasyondan kontrol et.
- İlk `.gitignore`, README ve `.env.example` dosyalarını hazırla.

### Kabul kriterleri

- Repository temiz şekilde clone edilebiliyor.
- Gerçek secret veya medya dosyası Git'te bulunmuyor.
- Antigravity proje talimatlarını okuyor.
- Henüz gereksiz altyapı veya ücretli servis açılmamış.

## Aşama 1 — En riskli konu: Android medya oynatma prototipi

### işler

- En küçük Expo + TypeScript uygulamasını oluştur.
- Expo SDK ile uyumlu `expo-audio` ve `expo-video` sürümlerini resmî dokümandan doğrula.
- Kullanıcının hak sahibi olduğu küçük yerel test MP3 ve MP4 dosyalarıyla dene.
- Audio play/pause/seek/next işlevlerini doğrula.
- Android development build oluştur ve gerçek telefona yükle. (acil değil sonra yapılabilir)
- Ekran kilidi, arka plan, bildirim kontrolleri, Bluetooth ve uygulama ekranı değişimi testlerini yap.
- Basit audio/video mode switch prototipi oluştur.

### kabul kriterleri

- Gerçek telefonda ses oynatılıyor.
- Ekran kilitlendiğinde beklenen süre boyunca kararlı oynatma doğrulandı.
- Bildirim/lock-screen kontrolleri çalışıyor veya eksikler açıkça kaydedildi.
- Ekran değişimi playback'i bozmuyor.
- `expo-audio` yeterli değilse alternatifler (native Media3 / uyumlu RN player) kanıt ve maliyetle karşılaştırıldı.

> Bu aşama tamamlanmadan tam backend, katalog sistemi veya ayrıntılı UI geliştirmeye başlama.

## Aşama 2 — Backend iskeleti ve veritabanı

### İşleR

- FastAPI uygulama iskeletini oluştur.
- Pydantic settings/configuration ekle.
- SQLAlchemy 2.x ve PostgreSQL bağlantısını kur.
- Alembic yapılandırmasını yap.
- Health endpoint'i ve ilk testleri ekle.
- Local development ve test ortamlarını ayır.

### Kabul Kriterleri

- Backend yerelde başlıyor.
- PostgreSQL bağlantısı test edilmiş.
- İlk migration üretilebiliyor ve temiz test veritabanına uygulanabiliyor.
- pytest temel testleri geçiyor.

## Aşama 3 — Katalog ve domain modeli

### İŞler

- Track, Artist, Album, MediaAsset, Playlist, PlaylistItem, Favorite ve User model taslağını doğrula.
- İlişkileri, constraint'leri, index'leri ve silme politikalarını tasarla.
- Alembic migration oluştur.
- Katalog listeleme, detay, arama ve playlist endpoint'lerini geliştir.
- API response sözleşmelerini OpenAPI ile doğrula.

### Kabul Kriterleri

- CRUD işlemleri otomatik testlerden geçiyor.
- Katalog verisi PostgreSQL'de kalıcı.
- API pagination ve temel filtrelemeyi destekliyor.
- Metadata ile gerçek medya dosyası birbirine karıştırılmıyor.

## Aşama 4 — Mobil uygulama ve backend entegrasyonu

### İşLer

- Expo Router ekran iskeletini oluştur.
- API client ve TanStack Query entegrasyonunu ekle.
- Katalog, track detail, playlist ve favorites ekranlarını bağla.
- Loading, error, empty ve offline durumlarını uygula.
- Tek kullanıcı kimlik doğrulamasını tasarla ve uygula.
- Hassas token'ları güvenli depoda tut.

### Kabul kriTerleri

- Mobil uygulama backend'den katalog okuyabiliyor.
- Playlist ve favori değişiklikleri backend'e kaydediliyor.
- Yetkisiz API erişimi engelleniyor.
- Secret'lar client bundle içinde bulunmuyor.

## Aşama 5 — Medya depolama ve stream

### İşlEr

- Kendi/hak sahibi olunan test medyası için Object Storage seçeneğini değerlendir.
- Maliyet, ücretsiz kota, gizlilik, egress ve API şartlarını karşılaştır.
- Upload ve download/access yetkilendirmesini tasarla.
- Signed URL akışını uygula.
- HTTP Range, seek, buffering ve URL süresi dolması davranışlarını test et.
- CDN ancak ihtiyaç varsa ekle.

### Kabul kritErleri

- Medya dosyası PostgreSQL'e yazılmıyor.
- Backend dosyaya erişme yetkisini kontrol ediyor.
- İstemci dosyayı doğrudan storage'dan oynatabiliyor.
- Seek ve yeniden deneme davranışı test edilmiş.

## Aşama 6 — Oynatıcıyı tamamla

### İŞLer

- Playback Manager'ı kalıcı uygulama servisi olarak düzenle.
- Queue, shuffle, repeat, next/previous ekle.
- Audio/video asset ilişkisi varsa klip modunu uygula.
- Dinleme olaylarını sınırlı ve anlamlı şekilde kaydet.
- Background playback ve Android media controls eksiklerini tamamla.
- Çevrimdışı indirmeyi yalnızca kaynak/lisans izin veriyorsa değerlendir.

### Kabul kriterLeri

- Player UI kapanıp açılsa bile playback state tutarlı.
- Kuyruk ve geçişler çalışıyor.
- Klip olmayan şarkıda hatalı video seçeneği gösterilmiyor.
- Audio/video geçişinde kaynak ve seek davranışı tanımlı.
- Uzun süreli cihaz testleri yapıldı.

## Aşama 7 — UI/UX, sağlamlaştırma ve güvenlik

### İşLEr

- Stitch veya benzeri tasarım aracında tasarım sistemi oluştur.
- Ekranları erişilebilirlik ve farklı ekran boyutlarına göre kontrol et.
- Hata mesajları ve empty states tamamla.
- Backend loglama, rate limit ve backup/restore planı ekle.
- Güvenlik kontrol listesi ve manuel test tamamla.

### Kabul kriterlerİ

- Kritik akışlar test edilmiş.
- Gizli bilgi/log sızıntısı yok.
- Backup geri yükleme denendi.
- Uygulama hata durumlarını kullanıcıya anlaşılır gösteriyor.

## Aşama 8 — Web (isteğe bağlı, mobil MVP sonrasında)

### iŞLer

- Web gerçekten gerekli mi karar ver.
- Gerekliyse Next.js + TypeScript istemcisi oluştur.
- Aynı FastAPI API'sini kullan.
- Web auth/cookie/CSRF yaklaşımını ayrıca tasarla.

### KabUl kriterleri

- Web ayrı iş mantığı veya ikinci backend üretmiyor.
- Mobil ve web aynı kullanıcı verisini tutarlı gösteriyor.

## Aşama 9 — Release ve bakım

### iŞler

- Release APK build.
- Android uygulama imzalama ve keystore yedeği.
- Sürümleme ve changelog.
- Production deployment.
- DB backup/restore, log ve hata izleme.

### kabul Kriterleri

- APK gerçek telefonda kurulup test edilmiş.
- Release anahtarı güvenli şekilde yedeklenmiş.
- Production secrets Git dışında.
- Geri dönüş/backup prosedürü yazılı.
