# Product Brief — Music App (Kişisel Müzik ve Klip Uygulaması)

## 1. Ürün tanımı

Music App, öncelikle kullanıcının kendi Android telefonunda kullanacağı kişisel bir müzik ve müzik klibi uygulamasıdır. Kullanıcı tek bir arayüzden müzik arşivini yönetebilmeli, parçaları çalabilmeli, çalma listeleri oluşturabilmeli ve mevcutsa aynı parçanın müzik klibine geçebilmelidir.

Ürünün hedefi Spotify'ın kataloğunu veya abonelik sistemini kopyalamak değildir. Hedef, kullanıcının yasal olarak erişebildiği yerel dosyaları, kendi depoladığı medya dosyalarını ve şartları izin veren üçüncü taraf kataloglarını tek bir kişiselleştirilmiş oynatıcı deneyiminde birleştirmektir.

## 2. Öncelikler

1. Android mobil uygulama birinci önceliktir.
2. Gerçek Android cihazda güvenilir müzik oynatma, özellikle arka plan oynatma, temel gereksinimdir.
3. Müzik ve klip arasında geçiş deneyimi desteklenmelidir; ancak her şarkıda klip bulunduğu varsayılmamalıdır.
4. Kullanıcı verileri ve medya metadata'sı bulut backend'i üzerinden cihazlar arasında senkronize edilebilir olmalıdır.
5. Web istemcisi mümkün bir sonraki aşamadır; mobil MVP'nin önüne geçmemelidir.
6. Ücretli AI abonelikleri veya gereksiz ücretli altyapı zorunlu kılınmamalıdır.

## 3. Hedef platform ve kullanıcı

- İlk platform: Android.
- İlk kullanıcı modeli: tek kullanıcı / kişisel kullanım.
- Gelecekte: web istemcisi ve gerekirse diğer cihazlar.
- iOS ve herkese açık çok kullanıcılı ürün ilk kapsamda değildir.

## 4. MVP işlevleri

### 4.1 Kütüphane

- Yerel veya kullanıcının erişim hakkına sahip olduğu medya dosyalarını listeleme.
- Şarkı adı, sanatçı, albüm ve süre metadata'sını gösterme.
- Arama ve temel sıralama.
- Kaynağı (yerel, kişisel bulut arşivi, yetkili üçüncü taraf sağlayıcı) ayırt etme.

### 4.2 Oynatma

- Play / pause.
- Seek / progress.
- Önceki / sonraki parça.
- Queue yönetimi.
- Shuffle ve repeat.
- Arka plan oynatma.
- Android medya bildirimi ve kilit ekranı kontrolleri.
- Ses odağı/arama/Bluetooth kulaklık gibi sistem olaylarını makul şekilde yönetme.

### 4.3 Çalma listeleri ve kişisel veriler

- Playlist oluşturma, yeniden adlandırma ve silme.
- Playlist'e parça ekleme/çıkarma ve sıralama.
- Favorilere ekleme/çıkarma.
- Son çalınanlar ve temel dinleme geçmişi.

### 4.4 Klip modu

- Bir parçaya bağlı ve oynatma hakkı bulunan video varlığı varsa klip moduna geçiş.
- Klip yoksa kullanıcıya açıkça bilgi verme.
- Ses ve video dosyalarının süre/başlangıç noktası farklı olabilir; senkronizasyon varsayımı yapma.
- Geçiş davranışı için ürün kararı ve gerçek cihaz testi gereklidir.

### 4.5 Bulut erişimi

- Kullanıcı kendi medya dosyalarını yetkili depolamaya yükleyebilir.
- Mobil istemci FastAPI'den katalog metadata'sı ve geçici medya erişim URL'si alır.
- Ses/video dosyasını mümkünse doğrudan Object Storage/CDN'den oynatır.

## 5. İlk sürümde kapsam dışı

- Spotify/Apple Music/YouTube ücretli katalog kısıtlarını aşmak.
- DRM çözmek, korumalı stream'i çıkarmak veya izinsiz indirme.
- Her ticari sanatçının tüm kataloğunu sağlamak.
- Sosyal ağ, takipçi, yorum ve paylaşım sistemi.
- Public signup ve çok kullanıcılı abonelik yönetimi.
- Öneri algoritması veya yapay zekâ DJ.
- Ücretli abonelik, reklam satışı veya ödeme altyapısı.
- iOS ve web'in mobil MVP ile aynı anda tamamlanması.
- Kendi ses/video transcoding altyapısını ilk aşamada kurmak.

## 6. Başarı ölçütleri

MVP başarılı sayılabilmesi için:

1. Gerçek Android cihazda yerel test parçası oynatılabilmeli.
2. Ekran kilitlendiğinde oynatma devam etmeli.
3. Bildirim/kilit ekranı kontrolleri çalışmalı.
4. Uygulama içi ekran değişiklikleri oynatmayı kesmemeli.
5. Şarkı kuyruğu ve playlist işlemleri hatasız çalışmalı.
6. Klip mevcut olduğunda video moduna geçilebilmeli; yoksa doğru boş durum gösterilmeli.
7. Backend'den alınan metadata ve kullanıcı verileri uygulama yeniden açıldığında korunmalı.
8. Kaynağın lisans ve teknik şartlarına aykırı bir medya akışı uygulanmamalı.

## 7. Açık ürün soruları

Bunlar henüz karara bağlanmamıştır; ajan kendi başına kesinleştirmemelidir:

- Müziklerin ana kaynağı: kullanıcının yerel dosyaları mı, kendi bulut arşivi mi, yoksa lisanslı katalog API'leri mi?
- Kullanıcı kendi bilgisayarından dosya yükleyecek mi, yoksa yalnızca telefondan mı içe aktaracak?
- Çevrimdışı indirme ilk sürümde gerekli mi?
- Klipler kullanıcının kendi video arşivinden mi, lisanslı kaynaktan mı gelecek?
- Web arayüzü daha sonra gerekli mi; gerekiyorsa yalnızca yönetim/kütüphane paneli mi yoksa tam oynatıcı mı olacak?
