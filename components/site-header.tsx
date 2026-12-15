import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { defaultSiteConfig } from "@/lib/site-config";

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="page-container flex h-16 items-center justify-between">
        <Link
          href="/"
          className="font-display text-xl font-semibold tracking-tight"
        >
          {defaultSiteConfig.name}
        </Link>
        <ThemeToggle />
      </div>
    </header>
  );
}
