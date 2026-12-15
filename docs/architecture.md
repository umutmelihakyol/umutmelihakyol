# Mimari

## Hedef

Kayıt Defteri, derleme veya paket yöneticisi gerektirmeyen, GitHub Pages üzerinde çalışan statik bir web uygulamasıdır.

## Teknoloji kararları

- HTML5 ve semantik sayfa işaretlemesi
- CSS3 ve tek ortak tasarım sistemi
- Vanilla JavaScript ve ES Modules
- JSON katalog dosyaları
- GitHub REST API ile katalog dosyalarını yönetme
- GitHub Actions ile güvenli veri hazırlama/doğrulama işleri
- GitHub Pages ile statik yayın
- LocalStorage ile cihaza özel kullanıcı arşivi

React, Vue, Angular, Next.js, Node.js uygulama çalışma zamanı veya harici veritabanı kullanılmaz.

## Veri katmanları

### Herkese açık katalog

`data/games.json`, `data/movies.json`, `data/series.json` ve `data/anime.json` tür bazında katalog dosyalarıdır. Bu dosyalar GitHub deposunda sürümlenir. Katalog içeriği kullanıcıya özel takip bilgisi içermez.

### Kişisel arşiv

Durum, ilerleme, puan, not, tarih, oynama süresi ve koleksiyonlar LocalStorage'da tutulur. Veri dışa/içe aktarma kullanıcı tarafından başlatılır. Tarayıcı depolaması cihazlar arası senkronizasyon sağlamaz; tarayıcı verisi silinirse yedek alınmamış bilgiler kaybolabilir.

## API sınırları

TMDB ve AniList entegrasyonları, sağlayıcının izin verdiği erişim ve CORS koşulları doğrulandıktan sonra istemciden okunabilir. IGDB'nin Twitch istemci sırrı tarayıcıya gönderilmez; IGDB sorguları gizli anahtarları kullanan GitHub Actions tabanlı bir içe aktarma/önbellek akışı üzerinden yürütülür.

API anahtarları yalnızca GitHub Actions Secrets gibi sunucu tarafı sır saklama alanlarında bulunur. `.env`, HTML, CSS, JavaScript veya JSON içine gerçek anahtar yazılmaz.

## Yönetim ve yetkilendirme

GitHub Pages kendi başına güvenli OAuth callback veya sunucu tarafı token saklama ortamı sağlamaz. Yönetim paneli yetkisiz kullanıcılara yazma izni vermez. GitHub depo yazma işlemi, tarayıcıda ortak veya kalıcı bir PAT saklayarak uygulanmaz. Uygun GitHub App/OAuth akışı için güvenli bir yetkilendirme aracısı gerekir; bu yoksa yönetim paneli yalnızca yerel JSON düzenleme ve dışa aktarma modunda çalışır.

GitHub REST API ile yazma uygulanırken dosya SHA değeri okunur, JSON doğrulanır ve eş zamanlı değişiklikte SHA çakışması kullanıcıya raporlanır.

## Dizin ilkeleri

- `assets/css/`: ortak stil ve tema
- `assets/js/`: uygulama çekirdeği, bileşenler, servisler ve sayfalar
- `data/`: herkese açık katalog JSON dosyaları
- `content/pages/`: düzenlenebilir sayfa metinleri
- `content/descriptions/`: uzun açıklama içerikleri
- `admin/`: katalog ve sayfa yönetim arayüzü
- `.github/workflows/`: CI, JSON doğrulama ve kontrollü API içe aktarma iş akışları

## Dağıtım

GitHub Pages kök dizinden statik dosyaları sunar. İstemci rotaları .html uzantılı bağımsız sayfalarla çalışır; böylece sunucu yönlendirmesine ihtiyaç duyulmaz. `404.html` özel hata görünümü sağlar.
