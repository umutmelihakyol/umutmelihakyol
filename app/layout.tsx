import type { Metadata } from "next";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/inter-tight";
import "./globals.css";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { defaultSiteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: {
    default: defaultSiteConfig.name,
    template: `%s · ${defaultSiteConfig.name}`,
  },
  description: defaultSiteConfig.description,
};

// Sayfa çizilmeden önce kayıtlı temayı uygular, böylece tema yanıp sönmez.
const themeInitScript = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark"){document.documentElement.setAttribute("data-theme",t)}}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={defaultSiteConfig.defaultLocale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
