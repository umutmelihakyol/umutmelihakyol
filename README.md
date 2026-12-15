# Kayıt Defteri

Oyun, film, dizi ve anime içeriklerini tek bir platformda toplayan kişisel
eğlence arşivi ve takip sitesi. Geliştirme GitHub üzerinden yürütülür.

> **Durum:** Aşama 1 (proje kurulumu). Katalog, kullanıcı hesapları, veritabanı
> ve yönetim paneli henüz yoktur. Ayrıntı için [yol haritasına](docs/roadmap.md)
> bakın.

## Teknolojiler

Next.js (App Router), TypeScript, React, Tailwind CSS. Planlanan: Supabase
(PostgreSQL, Auth, Storage), Recharts, Vercel.

## Başlarken

Gereksinim: Node.js 22 veya üzeri.

```bash
npm install
cp .env.example .env.local   # değerleri kendiniz doldurun
npm run dev
```

Uygulama http://localhost:3000 adresinde açılır. Tasarım sistemi önizlemesi
`/tasarim-sistemi` adresindedir.

## Komutlar

| Komut                  | Görev                         |
| ---------------------- | ----------------------------- |
| `npm run dev`          | Geliştirme sunucusu           |
| `npm run build`        | Üretim build'i                |
| `npm run typecheck`    | TypeScript kontrolü           |
| `npm run lint`         | ESLint                        |
| `npm test`             | Birim testleri (Vitest)       |
| `npm run format:check` | Biçim kontrolü (Prettier)     |

## Dal düzeni

`main` kararlı sürüm, `develop` aktif geliştirme, `feature/*` yeni özellikler,
`fix/*` hata düzeltmeleri, `hotfix/*` acil düzeltmeler. Değişiklikler Pull
Request ile aktarılır, CI geçmeden birleştirilmez.

## Güvenlik

Gerçek API anahtarı, parola veya token depoya gönderilmez. `.env.example`
yalnızca değişken adlarını içerir. Gerçek değerler GitHub Actions Secrets ile
Vercel/Supabase ortam ayarlarında tutulur.

## Belgeler

- [Mimari](docs/architecture.md)
- [Veritabanı taslağı](docs/database.md)
- [Yol haritası](docs/roadmap.md)
