# Mimari

## Hedef ve çalışma ortamı

Kayıt Defteri, GitHub Pages üzerinde derleme gerektirmeden çalışan statik bir web uygulamasıdır. Sayfalar `.html` uzantılı bağımsız dosyalardır; navigasyon sunucu yönlendirmesi gerektirmez.

## Teknoloji kararları

- HTML5, CSS3 ve Vanilla JavaScript ES Modules
- JSON katalog ve site yapılandırma dosyaları
- GitHub REST API ile içerik dosyası yönetimi
- GitHub Actions ile doğrulama, IGDB içe aktarma ve Pages dağıtımı
- GitHub Pages
- LocalStorage ile cihaza özel kişisel arşiv

React, Vue, Angular, Next.js, Node.js uygulama runtime'ı, npm veya herhangi bir veritabanı kullanılmaz.

## Veri katmanları

### Herkese açık katalog

`data/games.json`, `movies.json`, `series.json` ve `anime.json` her içerik türünün katalog dosyasıdır. Her kayıt kararlı bir `id`, `type`, başlık, açıklama, türler ve kaynak kimliği taşıyabilir. `manualFields` alanı yönetici tarafından elle korunacak değerleri belirtmek için ayrılmıştır.

`data/homepage.json` ana sayfa bölümlerini; `data/settings.json` site kimliğini ve görünüm ayarlarını taşır. Katalog dosyaları herkese açıktır; kişisel takip verisi bu dosyalara yazılmaz.

### Kişisel arşiv

Sürüm 1 LocalStorage anahtarı `kayit-defteri-data` olarak adlandırılmıştır. Profil, içerik takip kayıtları, durum geçmişi, puan, not, başlama/tamamlama tarihi, oyun süresi, sezon ilerlemesi, koleksiyon ve son görüntülenen kayıtlar burada saklanır.

Kişisel arşiv JSON olarak dışa/içe aktarılabilir. Tarayıcı depolaması cihazlar arası senkronizasyon sağlamaz ve silinmeye karşı yedek yerine geçmez.

## API entegrasyonları

- AniList: Admin panelinden GraphQL anime araması.
- TMDB: Admin panelinden Read Access Token ile film/dizi araması.
- IGDB: Twitch Client Credentials akışı, yalnızca GitHub Actions ortamında `TWITCH_CLIENT_ID` ve `TWITCH_CLIENT_SECRET` secrets ile çalışır. İçe aktarma sonucu katalog JSON dosyasına eklenir.

Gerçek API sırları HTML, CSS, JavaScript veya JSON dosyalarına yazılmaz. TMDB tokenı admin ekranındaki formda geçici olarak kullanılır ve kalıcı olarak saklanmaz.

## Yönetim ve yetkilendirme

GitHub Pages sunucu tarafı OAuth callback veya token proxy'si sunmaz. Admin paneli, depo sahibi GitHub hesabını doğrular ve yazma yetkisini kontrol eder. GitHub dosya yazma işlemi için kullanıcı tarafından sağlanan fine-grained token yalnızca sayfanın belleğinde tutulur; yalnızca bu depoya `Contents: Read and write` yetkisi verilmelidir.

Bu çözüm backend OAuth yerine geçmez. Token tarayıcı belleğinde kullanıldığı sürece istemci ortamında erişilebilir olabilir. Kısa ömürlü, tek depoya sınırlı token tercih edilmelidir. Gerçek çok kullanıcılı admin veya tokenı tarayıcıdan gizleme ihtiyacı doğarsa bu teknik kısıtla çelişir ve güvenli sunucu/kimlik aracısı gerektirir.

GitHub dosyası güncellenirken mevcut dosya okunur, SHA alınır, JSON doğrulanır ve SHA ile Contents API üzerinden commit yazılır. Eş zamanlı yazma çakışması kullanıcıya hata olarak iletilir.

## Dağıtım ve kalite

- `.github/workflows/ci.yml`: HTML lang/module, yerel kaynak bağlantıları, JSON ve Python syntax kontrolleri.
- `.github/workflows/import-igdb.yml`: manuel tetiklenen IGDB oyun içe aktarımı.
- `.github/workflows/pages.yml`: main dalında doğrulama, artifact oluşturma ve GitHub Pages deploy.
- `manifest.webmanifest` ve `sw.js`: temel PWA kurulum ve önbellek desteği.

## Klasör sorumlulukları

- `assets/css/`: ortak tasarım sistemi
- `assets/js/core/`: katalog, render, LocalStorage ve yardımcı fonksiyonlar
- `assets/js/main.js`: kullanıcı sayfaları
- `assets/js/admin.js`: yönetim ve API aktarımı
- `data/`: herkese açık katalog ve site ayarları
- `admin/`: yönetim ekranı
- `scripts/`: bağımlılıksız doğrulama ve IGDB içe aktarma
- `.github/workflows/`: CI, API içe aktarma ve Pages dağıtımı
