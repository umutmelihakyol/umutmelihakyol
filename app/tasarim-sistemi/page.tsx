import type { Metadata } from "next";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Tasarım sistemi" };

const COLOR_TOKENS = [
  ["background", "bg-background"],
  ["surface", "bg-surface"],
  ["surface-strong", "bg-surface-strong"],
  ["foreground", "bg-foreground"],
  ["muted", "bg-muted"],
  ["line", "bg-line"],
  ["accent", "bg-accent"],
  ["game", "bg-game"],
  ["movie", "bg-movie"],
  ["series", "bg-series"],
  ["anime", "bg-anime"],
] as const;

export default function DesignSystemPage() {
  return (
    <div className="page-container space-y-16 py-16">
      <header>
        <h1 className="text-4xl sm:text-5xl">Tasarım sistemi</h1>
        <p className="mt-4 max-w-xl text-muted">
          Renkler, yazı tipleri ve bileşenler ortak değişkenlerle yönetilir.
          Tema değiştirildiğinde bu sayfa da güncellenir.
        </p>
      </header>

      <section aria-labelledby="renkler">
        <h2 id="renkler" className="text-2xl">
          Renkler
        </h2>
        <ul className="mt-6 grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
          {COLOR_TOKENS.map(([name, cls]) => (
            <li key={name} className="bg-background p-4">
              <span className={`block h-12 border border-line ${cls}`} />
              <p className="mt-3 text-sm">{name}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="tipografi">
        <h2 id="tipografi" className="text-2xl">
          Tipografi
        </h2>
        <div className="mt-6 space-y-4">
          <p className="font-display text-5xl">Başlık yazı tipi</p>
          <p className="max-w-prose text-base">
            Gövde yazı tipi: Oyunlar, filmler, diziler ve animeler tek arşivde.
          </p>
          <p className="text-sm text-muted">İkincil metin ve açıklamalar</p>
        </div>
      </section>

      <section aria-labelledby="butonlar">
        <h2 id="butonlar" className="text-2xl">
          Butonlar
        </h2>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button>Birincil</Button>
          <Button variant="secondary">İkincil</Button>
          <Button variant="ghost">Sade</Button>
          <Button disabled>Devre dışı</Button>
        </div>
      </section>
    </div>
  );
}
