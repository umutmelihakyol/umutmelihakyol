# Veri modeli — Veritabanı kullanılmaz

Bu proje bir veritabanı kullanmaz. Bu dosya eski veritabanı taslağının yerine, JSON kataloglarının ve tarayıcıdaki kişisel arşivin sorumluluk sınırlarını açıklar.

## Katalog JSON

| Dosya | İçerik |
| --- | --- |
| `data/games.json` | Oyun kayıtları |
| `data/movies.json` | Film kayıtları |
| `data/series.json` | Dizi kayıtları |
| `data/anime.json` | Anime kayıtları |
| `data/genres.json` | Ortak tür sözlüğü |
| `data/settings.json` | Genel site ayarları |
| `data/homepage.json` | Ana sayfa bölümleri |

Her içerik kalıcı ve benzersiz bir `id` taşır. Dış API kimlikleri ayrı alanlarda tutulur. API'den gelen değerler ile yönetici tarafından kilitlenen/elle düzenlenen değerler birbirinden ayrılır.

## Kişisel LocalStorage

Kişisel veri şeması uygulama tarafından sürümlendirilir. İçerik durumu, kullanıcı puanı, notlar, başlama/tamamlama tarihleri, bölüm ilerlemesi, oyun süresi, favoriler ve koleksiyonlar kullanıcının tarayıcısında tutulur.

Katalog kimliğiyle kişisel takip kaydı birbirinden ayrıdır. Katalog güncellemeleri kullanıcının kişisel kayıtlarını ezmez.

## Yedekleme

Kullanıcı kendi kişisel arşivini JSON olarak dışa aktarabilir. İçe aktarmada şema sürümü ve veri yapısı doğrulanır. Geçersiz yedek içeriği mevcut verilerin üzerine yazmaz.

## Güvenlik

Kişisel veriler herkese açık katalog klasörüne yazılmaz. Tarayıcı LocalStorage alanı aynı cihazdaki diğer yerel kullanıcılar için güçlü şifreleme veya hesap tabanlı gizlilik sağlamaz. Hassas veriler burada tutulmamalıdır.
