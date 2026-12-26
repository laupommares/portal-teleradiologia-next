import "@fontsource-variable/geist";
import "./globals.css";

import type { Metadata } from "next";
import type { CSSProperties } from "react";

import { Toaster } from "@/components/ui/toast";
import { brand } from "@/config/brand";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return {
    title: { default: brand.name, template: `%s · ${brand.name}` },
    robots: { index: false, follow: false, noarchive: true },
    icons: { icon: "/favicon-centro.svg" },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" style={{ "--primary": brand.accent, "--primary-hover": brand.accentHover, "--sidebar": brand.accent } as CSSProperties}>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
