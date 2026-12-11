# Günlüğüm

Oyun, film, dizi ve anime kaydı. Astro ile statik olarak üretilir, GitHub Pages'te yayınlanır.

## Çalıştırma
```
npm install
npm run dev      # http://localhost:4321
npm run build    # dist/ klasörüne üretir
```

## Veri
`src/data/` altındaki dört JSON dosyası eski sitedekiyle aynı biçimdedir. Bir kaydı düzenleyip `main` dalına göndermek yeterli; GitHub Actions siteyi yeniden üretir.

## Yayın
Depo ayarlarında Settings > Pages > Source değerini **GitHub Actions** yap. `public/CNAME` alan adını korur.
