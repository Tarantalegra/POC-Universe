import type { Metadata, Viewport } from "next";
import { brand, brandCssVars } from "@/brand";
import { NewNoteProvider } from "@/components/app/new-note";
import { Providers } from "@/components/app/providers";
import { Shell } from "@/components/app/shell";
import "./globals.css";

export const metadata: Metadata = {
  title: brand.fullName,
  description: brand.slogan.en,
  applicationName: brand.name,
  appleWebApp: { capable: true, title: brand.name, statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: brand.colors.app,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={brand.fontClassName} style={brandCssVars() as React.CSSProperties}>
      <body>
        <Providers>
          <NewNoteProvider>
            <Shell>{children}</Shell>
          </NewNoteProvider>
        </Providers>
      </body>
    </html>
  );
}
