# Veritabanı taslağı

Bu belge bir **taslaktır**. Gerçek şema Aşama 3'te `supabase/migrations/`
altında migration dosyalarıyla oluşturulacaktır. Şu an hiçbir tablo
oluşturulmamıştır.

## İlkeler

- Ortak içerik kaydı (`media_items`) + türe özgü detay tabloları.
- Kullanıcı arşivi (`user_library`) ortak içerik kayıtlarından ayrıdır.
- Her kullanıcı tablosunda Row Level Security zorunludur.
- API kaynaklı alanlar ile elle düzenlenen alanlar ayrı tutulur, senkronizasyon
  elle düzenlenen alanı ezmez.
- Üretimde yıkıcı migration onaysız uygulanmaz.

## Tablo grupları

**Kullanıcı:** `profiles` (Supabase `auth.users` ile 1-1), roller
(yönetici, içerik yöneticisi, kullanıcı).

**Katalog:** `media_types`, `media_items`, `game_details`, `movie_details`,
`series_details`, `anime_details`, `seasons`, `episodes`, `genres`,
`media_genres`, `tags`, `media_tags`, `platforms`.

**Dış kaynak:** `external_sources`, `external_ids`, `api_integrations`.
`external_ids` içinde (sağlayıcı, dış kimlik) çifti benzersizdir, böylece
mükerrer içerik engellenir.

**Kişisel arşiv:** `user_library`, `play_history`, `watch_history`, `ratings`,
`reviews`, `collections`, `collection_items`, `activity_logs`.

**Site yönetimi:** `site_settings`, `homepage_sections`, `navigation_items`.

## Açık sorular (Aşama 3'te kararlaştırılacak)

- Rol bilgisi `profiles` içinde mi, ayrı bir `user_roles` tablosunda mı?
- Yumuşak silme (geri alınabilir silme) hangi tablolara uygulanacak?
- Dizi ve anime bölümleri için ortak `episodes` tablosu mu kullanılacak?
