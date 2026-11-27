# Kişisel Müzik Kaynak ve Depolama Politikası

## 1. Amaç

Bu belge, kullanıcının kişisel arşivindeki ses ve video dosyalarının sisteme aktarılması, saklanması ve sunulmasıyla ilgili teknik ve operasyonel kuralları tanımlar.

## 2. Desteklenen Formatlar

- **Ses Dosyaları**: `.mp3`, `.m4a`, `.flac`, `.wav`, `.ogg`
- **Klip / Video Dosyaları**: `.mp4`, `.webm`, `.mkv`
- **Kapak Görselleri**: `.jpg`, `.jpeg`, `.png`, `.webp`

## 3. Depolama İlkeleri

1. **Veritabanı Ayrımı**: Medya dosyalarının byte içerikleri asla PostgreSQL veya SQLite veritabanına doğrudan BLOB olarak kaydedilmez. Dosyalar dosya sisteminde (`media/` klasöründe veya Object Storage'da) tutulur; veritabanı yalnızca dosya konumu, sağlama toplamı (checksum/hash), süre, codec ve metadata tutar.
2. **Streaming & Seek**: Ses oynatımı için FastAPI `StreamingResponse` veya statik dosya sunumu HTTP `Range` başlıklarını tam olarak desteklemelidir. Böylece kullanıcı şarkının ortasına atladığında (seek yaptığında) dosyanın tamamı yeniden indirilmez.
3. **Metadata Çıkarma**: Dosya yüklendiğinde dosyadaki ID3 / Vorbis etiketleri (`mutagen` kütüphanesi kullanılarak) otomatik olarak okunur. Sanatçı, albüm ve şarkı adı otomatik doldurulur; eksikse kullanıcı arayüzünden güncellenebilir.
