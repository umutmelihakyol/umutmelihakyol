import games from '../data/games.json';
import movies from '../data/movies.json';
import series from '../data/series.json';
import anime from '../data/anime.json';

export type Kayit = {
  id: string; status: string; title: string; image?: string; platform?: string;
  genres?: string[]; score?: number | null; finished?: string | null; year?: number;
  favorite?: boolean; updatedAt?: string; [k: string]: any;
};

const izle = { bitirdim: 'İzledim', oynuyorum: 'İzliyorum', biraktim: 'Bıraktım', istek: 'Listede' };

export const KATEGORILER = {
  oyun:  { ad: 'Oyun',  baslik: 'Oyunlar',  oran: '16 / 10', veri: games as Kayit[],
           durum: { bitirdim: 'Bitirdim', oynuyorum: 'Oynuyorum', biraktim: 'Bıraktım', istek: 'Listede' } },
  film:  { ad: 'Film',  baslik: 'Filmler',  oran: '2 / 3',   veri: movies as Kayit[], durum: izle },
  dizi:  { ad: 'Dizi',  baslik: 'Diziler',  oran: '2 / 3',   veri: series as Kayit[], durum: izle },
  anime: { ad: 'Anime', baslik: 'Animeler', oran: '2 / 3',   veri: anime as Kayit[],  durum: izle },
} as const;

export type Slug = keyof typeof KATEGORILER;
export const SLUGLAR = Object.keys(KATEGORILER) as Slug[];

const zaman = (k: Kayit) => Date.parse(k.updatedAt || k.finished || '') || 0;
export const yeniden = (liste: Kayit[]) => [...liste].sort((a, b) => zaman(b) - zaman(a));

export function ortalama(liste: Kayit[]) {
  const p = liste.map((k) => k.score).filter((s): s is number => typeof s === 'number');
  return p.length ? (p.reduce((a, b) => a + b, 0) / p.length).toFixed(1).replace('.', ',') : '–';
}
export const puan = (s?: number | null) => (typeof s === 'number' ? String(s).replace('.', ',') : '');
