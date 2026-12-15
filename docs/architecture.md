# Mimari

## Genel bakış

Next.js (App Router) + TypeScript uygulaması. Veri, kimlik doğrulama ve dosya
depolama Supabase üzerinde (PostgreSQL, Auth, Storage). Yayın Vercel üzerinden,
CI GitHub Actions ile.

## Klasör yapısı

| Klasör                | Görev                                                                  |
| --------------------- | ---------------------------------------------------------------------- |
| `app/`                | Sayfalar ve route'lar (App Router)                                     |
| `components/`         | Paylaşılan arayüz bileşenleri, `components/ui/` temel parçalar         |
| `features/`           | Özellik modülleri: `games`, `movies`, `series`, `anime`, `admin` vb.   |
| `lib/`                | Yardımcılar, ayar ve ortam değişkeni tanımları                         |
| `services/`           | Dış servis katmanı. `services/providers/` IGDB, TMDB, AniList adapter'ları |
| `hooks/`              | React hook'ları                                                        |
| `types/`              | Ortak TypeScript tipleri                                               |
| `supabase/`           | Migration dosyaları ve Supabase yapılandırması                         |
| `tests/`              | Birim ve entegrasyon testleri                                          |
| `docs/`               | Proje belgeleri                                                        |

## Temel kararlar

- **Modülerlik:** Oyun, film, dizi ve anime özellikleri `features/` altında
  bağımsız geliştirilir, ortak içerik altyapısını (`media_items`) kullanır.
- **Sağlayıcı bağımsız API katmanı:** Her dış API `ContentProvider` arayüzünü
  (`services/providers/types.ts`) uygular. Bu arayüz Aşama 1'de yalnızca
  sözleşme olarak tanımlıdır, gerçek adapter'lar Aşama 5'tedir.
- **Tasarım değişkenleri:** Tüm renk, yazı tipi ve hareket değerleri
  `app/globals.css` içinde CSS değişkenidir. Marka rengi ileride site
  ayarlarından ezilecektir.
- **Yazı tipleri:** Google Fonts yerine npm paketleriyle (`@fontsource-variable`)
  kendi sunucumuzdan yüklenir. Bu, build'in dış ağa bağımlı olmasını önler.
- **Sırlar:** Gerçek anahtarlar depoda tutulmaz. `.env.example` yalnızca
  adları listeler, `lib/env.ts` hangi değişkenlerin eksik olduğunu bildirir.
- **Yetkilendirme:** Aşama 3'te Supabase RLS ile veritabanı katmanında, ayrıca
  sunucu tarafında uygulanacak.

## Hosting notu

GitHub Pages tam özellikli Next.js sunucusunu çalıştıramaz. Yayın Vercel ile
yapılır, GitHub deposu Vercel'e bağlanır.
