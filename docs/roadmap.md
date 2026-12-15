# Yol haritası

| Aşama | Kapsam | Durum |
| --- | --- | --- |
| 1 | Mevcut depo analizi ve statik mimari | Tamamlandı |
| 2 | Marka kimliği, ana sayfa ve sayfa tasarımı | Tamamlandı |
| 3 | JSON katalogları ve veri erişim katmanı | Tamamlandı |
| 4 | TMDB, AniList ve IGDB aktarım akışları | İlk sürüm tamamlandı |
| 5 | GitHub JSON yönetim paneli | İlk sürüm tamamlandı |
| 6 | LocalStorage takip, profil, koleksiyon ve istatistikler | İlk sürüm tamamlandı |
| 7 | Keşfet, arama, rastgele seçim ve takvim | İlk sürüm tamamlandı |
| 8 | Statik doğrulama ve Python iş akışı kontrolleri | CI'da başarılı |
| 9 | GitHub Pages yayın | Deploy başarılı |

## Tamamlanan ilk sürüm

- Statik HTML/CSS/Vanilla JavaScript mimarisi; Node/npm/framework/veritabanı yok.
- Dört katalog JSON dosyası ve global arama/filtreleme.
- Kategori ve detay ekranları.
- LocalStorage kişisel arşiv; durumlar, puan, not, favori, tarihler, oyun süresi ve sezon ilerlemesi.
- Profil ve JSON yedekleme; koleksiyonlar; kişisel istatistikler.
- Admin panelinde içerik CRUD, JSON düzenleme, ana sayfa ve site ayarları.
- AniList ve TMDB arama/önizleme; IGDB Actions içe aktarma.
- GitHub Actions statik doğrulama ve GitHub Pages dağıtımı.
- Temel PWA manifest/service worker ve 404 sayfası.

## Bilinen sınırlar ve sonraki geliştirmeler

- GitHub Pages sunucu taraflı OAuth sunmaz. Admin mevcut ilk sürümde depo-sınırlı fine-grained tokenı sayfa belleğinde kullanır. Çok kullanıcılı/güvenli OAuth için backend veya güvenli token aracısı gerekir.
- TMDB, AniList ve IGDB sırları kullanıcı tarafından yapılandırılmalıdır. IGDB için Actions Secrets; TMDB tokenı admin sayfasına geçici olarak verilir.
- Kişisel kayıtlar cihazlar arası eşitlenmez.
- Sezon ve bölüm ilerlemesi sezonda izlenen toplam bölüm sayısıdır; tek tek bölüm günlük kaydı sonraki sürüme kalmıştır.
- Gelişmiş kişiselleştirilmiş öneri algoritması, ayrıntılı bölüm takvimi, oyuncu/yönetmen/stüdyo filtreleri ve görsel galeri/fragman embed deneyimi sonraki geliştirme alanlarıdır.
- Otomatik testler statik dosya, yerel bağlantı, JSON ve Python syntax kontrolleridir; farklı ekranlarda gerçek cihaz testleri ayrıca yapılmalıdır.
