# Yol haritası

| Aşama | Konu                                   | Durum                |
| ----- | -------------------------------------- | -------------------- |
| 1     | GitHub proje kurulumu                  | Bu PR ile tamamlanır |
| 2     | Tasarım ve ana sayfa                   | Bekliyor             |
| 3     | Veritabanı ve kullanıcı sistemi        | Bekliyor             |
| 4     | Katalog ve içerik yönetimi             | Bekliyor             |
| 5     | API entegrasyonları                    | Bekliyor             |
| 6     | Kişisel arşiv                          | Bekliyor             |
| 7     | Yönetim paneli                         | Bekliyor             |
| 8     | İstatistikler ve ek özellikler         | Bekliyor             |
| 9     | Test ve yayına alma                    | Bekliyor             |

## Aşama 1 kapsamı

- Next.js, TypeScript, Tailwind altyapısı ve klasör yapısı
- Tasarım değişkenleri, açık/koyu/sistem tema, temel bileşenler
- Vitest ile test altyapısı
- GitHub Actions CI (typecheck, lint, format, test, build, bağımlılık denetimi)
- `.env.example`, README, mimari ve veritabanı taslağı

## Aşama 1'de olmayanlar

Supabase bağlantısı, veritabanı, kimlik doğrulama, API adapter'ları ve yönetim
paneli sonraki aşamalardadır. Ana sayfadaki içerik kartları yer tutucudur.
Migration kontrolü ve Vercel bağlantısı da henüz yapılmamıştır.
