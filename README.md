# Kayıt Defteri

Oyun, film, dizi ve anime içeriklerini keşfetmek, arşivlemek, izleme/oynama durumlarını kaydetmek ve kişisel istatistiklerini görmek için hazırlanmış statik eğlence platformu.

**Canlı site:** https://umutmelihakyol.github.io/umutmelihakyol/

**Teknoloji:** HTML5, CSS3, Vanilla JavaScript (ES Modules), JSON, GitHub REST API, GitHub Actions ve GitHub Pages. Harici veritabanı, framework, Node.js, npm veya build adımı kullanılmaz.

## Mevcut özellikler

- Koyu/açık tema ve responsive navigasyon.
- Oyun, film, dizi ve anime katalogları; kategoriye göre arama, tür/yıl filtresi ve sıralama.
- İçerik detay görünümü; durum, kişisel puan, not, tarihler, favori, oyun süresi ve sezon bazlı bölüm ilerlemesi.
- LocalStorage kişisel profil, koleksiyonlar, son görüntülenenler, rastgele seçim, yayın takvimi ve istatistikler.
- Kişisel verileri JSON olarak dışa ve içe aktarma.
- Admin panelinde içerik ekleme/düzenleme/silme, JSON dosyalarını okuma/düzenleme, ana sayfa bölümleri ve site ayarları.
- AniList anime arama, TMDB film/dizi arama ve IGDB için GitHub Actions aktarım iş akışı.
- PWA manifest ve temel service worker önbelleği.
- HTML/yerel bağlantı/JSON ve Python betik doğrulaması yapan GitHub Actions CI.

## Kullanım

Site GitHub Pages üzerinden derlemesiz olarak yayınlanır. Yerel geliştirme için herhangi bir statik dosya sunucusu kullanılabilir; ES Modules nedeniyle dosyaları doğrudan `file://` üzerinden açmak yerine HTTP(S) üzerinden sunmak gerekir.

### Admin paneli

1. [Yönetim panelini](https://umutmelihakyol.github.io/umutmelihakyol/admin/) HTTPS üzerinden aç ve yönetici parolasını gir.
2. GitHub'da bu depoya özel bir *fine-grained personal access token* oluştur. Yalnızca `umutmelihakyol/umutmelihakyol` deposunu seç.
3. `Contents: Read and write` ve IGDB iş akışını panelden başlatmak için `Actions: Read and write` izinlerini ver.
4. Tokenı Yönetim Merkezi → GitHub bağlantısı bölümüne bir kez gir. Token, yönetici parolanla PBKDF2 ve AES-GCM kullanılarak şifrelenip bu tarayıcı profilinde saklanır; sonraki oturumlarda parola doğru girildiğinde otomatik çözülür. Tarayıcı verilerini temizlersen veya başka cihaz kullanırsan yeniden girmen gerekir.
5. IGDB için depo ayarlarında Actions Secrets alanına `TWITCH_CLIENT_ID` ve `TWITCH_CLIENT_SECRET` ekle. Yönetim Merkezi → Oyun ekle · IGDB alanında oyun adını arat; iş akışı en iyi IGDB eşleşmesini oyun kataloğuna ekleyip site verisini günceller.
6. Ana sayfa raflarını, karşılama metnini, site adını, vurgu rengini ve menü bağlantılarını ilgili yönetim ekranlarından düzenle. Tam JSON yedeğini istediğin zaman indirip geri yükleyebilirsin.

Yönetici parolası PBKDF2 tabanlı istemci doğrulamasıdır. GitHub Pages statik bir barındırma olduğu için sunucu taraflı oturum açma sağlamaz. Token cihazda açık metin olarak değil, paroladan türetilen AES-GCM anahtarıyla şifrelenmiş biçimde tutulur; yönetim oturumu açıkken aynı kaynakta çalışan JavaScript tokena erişebilir. Gerçek sunucu taraflı erişim kontrolü için Cloudflare Access gibi bir edge-auth katmanı gerekir. Tokenı başka depolara yetki vermeden, yalnızca bu depoya sınırlandır.

### API aktarımı

- **AniList:** Anime ara ve `Arşive ekle` seç. Özet, kapak, tarih, tür, stüdyo, ekip, sezon/bölüm ve kaynak puanı otomatik kaydedilir.
- **TMDB:** Read Access Tokenı bir kez gir. Film veya dizi ara ve `Arşive ekle` seç. Ayrıntı uç noktalarından türler, oyuncular, yönetmen/yaratıcılar, şirketler, sezonlar, bölümler, fragman ve puanlar otomatik doldurulur. Token yönetici parolanla şifrelenmiş cihaz kasasında saklanır.
- **IGDB:** Depo Actions Secrets alanında `TWITCH_CLIENT_ID` ve `TWITCH_CLIENT_SECRET` bulunmalı. Yönetim Merkezi → Oyun ekle · IGDB alanında oyun adını ara. Poster, görseller, türler, platformlar, şirketler, modlar, temalar, bağlantılar ve kaynak puanları iş akışında otomatik eklenir.

İçerik kayda eklendikten sonra `Kişisel takibi aç` bağlantısıyla detay sayfasına geç. Sen yalnızca başlama tarihi, bitirme tarihi ve kişisel puanını girersin; durum bu tarihlerden otomatik hesaplanır. Dış kaynaklardan gelen kayıtları ve görselleri kullanırken ilgili sağlayıcının atıf ve kullanım koşullarına uy.

## Veri modeli

- `data/games.json`, `movies.json`, `series.json`, `anime.json`: herkese açık katalog kayıtları.
- `data/homepage.json`: ana sayfa raflarının başlığı, sırası, görünürlüğü ve kayıt sayısı.
- `data/settings.json`: site adı, açıklama, tema ve vurgu rengi.
- `data/genres.json`: ortak tür sözlüğü.
- Kişisel profil, takip, puan, not, favori, bölüm ilerlemesi ve koleksiyonlar: yalnızca tarayıcı LocalStorage.

LocalStorage cihazlar arasında senkronize olmaz. Tarayıcı verisi silinirse yedek alınmamış kişisel kayıtlar kaybolur. JSON yedek dosyanı güvenli bir yerde sakla. Siteye çevrimiçi kullanıcı hesabı sunulmaz.

## Geliştirme

- Ana dal: `main`
- Statik doğrulama: `python3 scripts/validate_site.py`
- Python iş akışı sözdizimi: `python3 -m py_compile scripts/*.py`
- GitHub Actions CI, HTML sayfalarını, yerel varlık bağlantılarını, JSON dosyalarını ve Python betiklerini kontrol eder.
- `main` dalına commit/merge yapıldığında `.github/workflows/pages.yml` GitHub Pages yayını oluşturur.

Geliştirme dalları ve pull request kullan. Ana dala doğrudan ve denetimsiz değişiklik yapma.

## Bilinen sınırlar

- Sunucu veya veritabanı olmadığı için gerçek çevrimiçi kullanıcı hesabı, sunucu tarafı OAuth ve cihazlar arası senkronizasyon yoktur.
- Admin GitHub erişimi, kullanıcı tarafından sağlanan repo-sınırlı token ile bu tarayıcı oturumunda çalışır; bunu backend OAuth olarak değerlendirme.
- TMDB ve AniList arama/aktarım akışları yönetim panelindedir. IGDB içe aktarma GitHub Actions ile yapılır.
- Takvim yalnızca katalogda kayıtlı tarihlere dayanır. Otomatik canlı yayın takvimi veya kişiselleştirilmiş öneri motoru mevcut değildir.
- Dizi/anime ilerlemesi sezon toplamları düzeyindedir; tek tek bölüm başına ayrıntılı günlük henüz bulunmaz.

## Kaynaklar ve haklar

TMDB, IGDB, AniList ve ilgili görsel sağlayıcılarının API kullanım şartları, atıf ve marka/görsel hakları gözetilmelidir. Sağlayıcıların içerik ve görsel verileri projeye otomatik olarak devredilmiş sayılmaz.
