import { defaultSiteConfig } from "@/lib/site-config";
import { MEDIA_TYPES, MEDIA_TYPE_LABELS, type MediaType } from "@/types/media";

const TYPE_COLOR_CLASS: Record<MediaType, string> = {
  game: "bg-game",
  movie: "bg-movie",
  series: "bg-series",
  anime: "bg-anime",
};

/**
 * Aşama 1 geçici ana sayfası. Gerçek ana sayfa bölümleri Aşama 2'de
 * tasarlanacak ve Aşama 7'de yönetim panelinden yönetilecek.
 */
export default function HomePage() {
  return (
    <div className="page-container py-16 sm:py-24">
      <p className="text-sm uppercase tracking-widest text-muted">
        Kişisel eğlence arşivi
      </p>
      <h1 className="mt-4 max-w-3xl text-5xl leading-[1.05] sm:text-7xl">
        {defaultSiteConfig.name}
      </h1>
      <p className="mt-6 max-w-xl text-lg text-muted">
        {defaultSiteConfig.description}
      </p>

      <ul className="mt-16 grid grid-cols-2 border-l border-t border-line lg:grid-cols-4">
        {MEDIA_TYPES.map((type) => (
          <li key={type} className="border-b border-r border-line p-6 sm:p-8">
            <span
              aria-hidden
              className={`block h-1 w-8 ${TYPE_COLOR_CLASS[type]}`}
            />
            <p className="mt-6 font-display text-2xl">
              {MEDIA_TYPE_LABELS[type]}
            </p>
            <p className="mt-2 text-sm text-muted">Katalog yakında</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
