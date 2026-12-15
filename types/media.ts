/** Platformdaki dört ana içerik türü. */
export const MEDIA_TYPES = ["game", "movie", "series", "anime"] as const;

export type MediaType = (typeof MEDIA_TYPES)[number];

export const MEDIA_TYPE_LABELS: Record<MediaType, string> = {
  game: "Oyunlar",
  movie: "Filmler",
  series: "Diziler",
  anime: "Animeler",
};

export const MEDIA_TYPE_SLUGS: Record<MediaType, string> = {
  game: "oyunlar",
  movie: "filmler",
  series: "diziler",
  anime: "animeler",
};

export function isMediaType(value: string): value is MediaType {
  return (MEDIA_TYPES as readonly string[]).includes(value);
}
