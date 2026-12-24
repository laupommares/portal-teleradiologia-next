import "@fontsource/inter/latin-300.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "material-icons/iconfont/filled.css";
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
    <html lang="es" style={{ "--color-accent": brand.accent, "--color-hover": brand.accentHover } as CSSProperties}>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
