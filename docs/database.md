# Veri modeli — Veritabanı yok

Bu projede harici veya yerel veritabanı kullanılmaz. Katalog GitHub deposundaki JSON dosyalarında, kullanıcıya özel veriler ise tarayıcı LocalStorage alanında saklanır.

## Katalog JSON dosyaları

| Dosya | Sorumluluk |
| --- | --- |
| `data/games.json` | Oyun kataloğu |
| `data/movies.json` | Film kataloğu |
| `data/series.json` | Dizi kataloğu |
| `data/anime.json` | Anime kataloğu |
| `data/genres.json` | Ortak tür sözlüğü |
| `data/settings.json` | Site adı ve görünüm ayarları |
| `data/homepage.json` | Ana sayfa bölümleri |

Tür katalogları `schemaVersion`, `updatedAt` ve `items` alanlarını taşır. Her kayıt benzersiz ve kalıcı `id` taşır. Dış API kimlikleri `source.provider` ve `source.id` içinde saklanır. API kaynak verisi ile elle düzenlenen alanlar `manualFields` sayesinde ayrı tutulabilir.

## LocalStorage kişisel veri

Anahtar: `kayit-defteri-data`

| Alan | İçerik |
| --- | --- |
| `profile` | Görünen ad ve kısa açıklama |
| `library` | Her içerik için durum, favori, puan, not, tarihler ve ilerleme |
| `collections` | Kullanıcının özel listeleri ve içerik kimlikleri |
| `recent` | Son görüntülenen içerikler |

Oyun süresi dakika olarak kaydedilir. Dizi ve anime ilerlemesi sezon bazında bölüm sayısı olarak tutulur. Kişisel kayıtlar herkese açık JSON dosyalarına gönderilmez.

## Yedekleme ve gizlilik

JSON yedeği kullanıcı tarafından oluşturulur ve geri yüklenir. İçe aktarmada sürüm ve temel şema doğrulanır. LocalStorage şifreli veya hesap korumalı bir kasa değildir; aynı tarayıcı profilini kullanan başka kişiler bu verileri görebilir. Tarayıcı verisi silinirse yedek alınmamış bilgiler kaybolabilir.
