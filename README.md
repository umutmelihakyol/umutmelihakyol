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

1. [Yönetim panelini](https://umutmelihakyol.github.io/umutmelihakyol/admin/) HTTPS üzerinden aç ve yönetim parolasını gir. HTTP istekleri HTTPS'ye yönlendirilir.
2. GitHub'da bu depoya özel bir *fine-grained personal access token* oluştur.
3. Yalnızca `umutmelihakyol/umutmelihakyol` deposunu seç; `Contents: Read and write` izni ver.
4. Tokenı admin paneline yapıştırıp bağlan. Panel GitHub kullanıcı adını ve depoda yazma iznini doğrular.
5. Token sayfa belleğinde tutulur; LocalStorage'a veya repoya kaydedilmez. Sayfayı kapatınca kaybolur. İşin bitince bağlantıyı kes.

Yönetim parolası ekranı PBKDF2 tabanlı istemci tarafı bir giriş kapısıdır; GitHub Pages statik olduğu için bu ekran tek başına gerçek sunucu taraflı kimlik doğrulama sayılmaz ve kaynak kodu inceleyebilen biri tarafından aşılabilir. Gerçek erişim kontrolü için Cloudflare Access gibi bir edge-auth katmanı gerekir. Parola doğrulaması Web Crypto PBKDF2-SHA256 ile 310.000 tur kullanır; parola değiştirileceğinde `assets/js/admin.js` içindeki `ADMIN_PASSWORD_SALT` ve `ADMIN_PASSWORD_HASH` değerleri yeni parola için yeniden üretilmelidir. Düz metin parolayı depoya ekleme. Admin paneli ayrıca sunucu taraflı OAuth kullanmaz; GitHub Pages backend çalıştırmadığı için tokenı tarayıcıdan tamamen gizlemek mümkün değildir. Sadece bu depoya sınırlandırılmış, kısa ömürlü token kullan ve başka kullanıcılarla paylaşma.

### API aktarımı

- **AniList:** Admin > API aktarımı bölümünde anime ara; seçtiğin kaydı forma aktar, kontrol et ve kaydet.
- **TMDB:** Admin > API aktarımı bölümüne TMDB Read Access Token gir; film veya dizi ara, önizle ve forma aktar. Token sayfa belleğinde kalır, depoya yazılmaz.
- **IGDB:** Depo ayarlarından Actions secrets bölümüne `TWITCH_CLIENT_ID` ve `TWITCH_CLIENT_SECRET` ekle. Sonra Actions > Import game from IGDB iş akışını `workflow_dispatch` ile çalıştırıp oyun adını gir. İş akışı `data/games.json` dosyasına yeni kaydı ekler ve commit eder. IGDB anahtarı tarayıcıya gönderilmez.

Dış kaynaklardan gelen kayıtları kaydetmeden önce düzenle. Kaynak kullanımı, atıf ve görsel hakları ilgili sağlayıcının şartlarına tabidir.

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
