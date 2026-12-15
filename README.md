# Kayıt Defteri

Oyun, film, dizi ve anime içeriklerini kişisel bir arşivde keşfetmek, kaydetmek ve takip etmek için geliştirilen statik web platformu.

**Hedef mimari:** GitHub Pages + HTML5 + CSS3 + Vanilla JavaScript (ES Modules) + JSON. Harici veritabanı kullanılmaz.

## Proje durumu

- [x] Aşama 1 — Mevcut depo analizi ve statik mimari kararı
- [x] Aşama 2 — Marka dili, ana sayfa ve kategori sayfalarının ilk tasarım temeli
- [ ] Aşama 3 — JSON katalogları ve veri erişim katmanı
- [ ] Aşama 4 — TMDB, AniList ve IGDB veri aktarımı
- [ ] Aşama 5 — GitHub tabanlı yönetim paneli
- [ ] Aşama 6 — LocalStorage kişisel arşiv, takip ve istatistikler
- [ ] Aşama 7 — Keşif, koleksiyon ve takvim özellikleri
- [ ] Aşama 8 — Test ve erişilebilirlik kontrolleri
- [ ] Aşama 9 — GitHub Pages yayın doğrulaması

## Başlangıç

Bu sürüm derleme gerektirmez. Depoyu klonladıktan sonra `index.html` dosyasını açabilir veya klasörü statik bir yerel sunucu üzerinden sunabilirsin. Site GitHub Pages üzerinde kök dizinden yayınlanacak şekilde hazırlanır.

## Klasörler

- `assets/css/` — ortak tasarım sistemi
- `assets/js/` — Vanilla JavaScript uygulama kodu
- `assets/icons/` — marka ve arayüz ikonları
- `data/` — herkese açık katalog JSON dosyaları (Aşama 3'te eklenecek)
- `content/` — site metinleri ve sayfa içerikleri

## Veri ve güvenlik ilkeleri

- Katalog verileri GitHub deposunda JSON olarak saklanır.
- Kişisel takip, puan, not ve koleksiyon verileri yalnızca kullanıcının tarayıcısındaki LocalStorage alanında tutulur.
- Kişisel veriler açık kullanıcı onayı olmadan depoya gönderilmez.
- GitHub Pages üzerinde sunucu kodu çalıştırılmaz. Bu nedenle gizli API anahtarları tarayıcıya konulmaz.
- IGDB gibi sunucu tarafı kimlik doğrulaması gerektiren sağlayıcılar için anahtarları GitHub Actions Secrets içinde tutan kontrollü veri içe aktarma akışı kullanılacaktır.
- GitHub dosyalarına yazma yetkisi, herkese açık JavaScript'e gömülmüş bir Personal Access Token ile verilmez.
- Bu statik sürüm gerçek kullanıcı hesapları veya ortak kullanıcı veritabanı sunduğunu iddia etmez.

## Tasarım

Koyu tema varsayılandır. Tema tercihi tarayıcıda saklanır. Arayüz klavye erişimini, azaltılmış hareket tercihini ve mobil ekranları dikkate alır.

## Katkı ve geliştirme

Geliştirmeler önce açıklayıcı isimli ayrı dallarda yapılır. Mevcut dosyalar incelenmeden silinmez veya üzerine yazılmaz. Her aşama sonunda değişiklikler, test durumu ve bilinen eksikler kaydedilir.

## Lisans ve içerik kaynakları

API sağlayıcılarının kullanım şartları, atıf kuralları ve görsel lisansları entegrasyon aşamasında dikkate alınacaktır. Kişisel kullanım veya herkese açık katalog için sağlayıcıların marka ve içerik hakları otomatik olarak devredilmiş sayılmaz.
