import { defaultSiteConfig } from "@/lib/site-config";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line">
      <div className="page-container flex h-16 items-center text-sm text-muted">
        {defaultSiteConfig.name}
      </div>
    </footer>
  );
}
