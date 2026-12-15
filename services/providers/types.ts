import type { MediaType } from "@/types/media";

/**
 * Sağlayıcıdan bağımsız içerik sözleşmesi.
 *
 * IGDB, TMDB ve AniList için ayrı adapter'lar Aşama 5'te bu arayüzü
 * uygulayacak. Böylece bir sağlayıcı değiştiğinde uygulamanın geri kalanı
 * etkilenmez. Şu an yalnızca sözleşme tanımlıdır, gerçek bir adapter yoktur.
 */

export type ProviderId = "igdb" | "tmdb" | "anilist" | "myanimelist";

export type ProviderSearchResult = {
  provider: ProviderId;
  externalId: string;
  mediaType: MediaType;
  title: string;
  originalTitle?: string;
  releaseYear?: number;
  posterUrl?: string;
};

export type ProviderSearchOptions = {
  mediaType: MediaType;
  query: string;
  page?: number;
};

export interface ContentProvider {
  readonly id: ProviderId;
  /** Bu sağlayıcının hangi içerik türlerini desteklediği. */
  readonly supportedTypes: readonly MediaType[];
  /** API anahtarı vb. yapılandırma eksiksiz mi? */
  isConfigured(): boolean;
  search(options: ProviderSearchOptions): Promise<ProviderSearchResult[]>;
}
