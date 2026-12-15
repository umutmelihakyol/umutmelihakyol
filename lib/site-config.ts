/**
 * Varsayılan site ayarları.
 *
 * Aşama 7'de bu değerler `site_settings` tablosundan okunacak ve yönetim
 * panelinden değiştirilebilecek. Bu dosya yalnızca veritabanı ayarı
 * bulunmadığında kullanılan güvenli varsayılanları tutar.
 */
export const defaultSiteConfig = {
  name: "Kayıt Defteri",
  description:
    "Oynadığın oyunları, izlediğin filmleri, dizileri ve animeleri tek yerde arşivle.",
  defaultTheme: "system",
  defaultLocale: "tr",
} as const;

export type SiteConfig = typeof defaultSiteConfig;
