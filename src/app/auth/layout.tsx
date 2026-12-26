import { redirect } from "next/navigation";

import { BrandMark } from "@/components/layout/brand-mark";
import { brand } from "@/config/brand";
import { getActor } from "@/server/session";

const PREVIEW = [
  { modality: "TC", study: "TC de tórax", status: "Informado", active: true },
  { modality: "RM", study: "RM de rodilla", status: "Asignado", active: false },
  { modality: "RX", study: "RX de columna", status: "Sin asignar", active: false },
];

export default async function AuthLayout({ children }: LayoutProps<"/auth">) {
  if (await getActor()) redirect("/");
  return (
    <div className="flex min-h-svh flex-col bg-sidebar lg:flex-row lg:bg-background">
      <section className="hidden w-1/2 flex-col justify-between bg-sidebar p-12 text-sidebar-foreground lg:flex xl:px-16">
        <BrandMark name={brand.name} size="lg" />
        <div className="my-8 max-w-md space-y-8">
          <div className="space-y-3">
            <p className="text-3xl leading-tight font-semibold text-balance xl:text-4xl">Estudios e informes, en un mismo lugar.</p>
            <p className="text-base leading-relaxed text-sidebar-foreground/70">Del envío de las imágenes al informe finalizado.</p>
          </div>
          {/* Muestra ilustrativa, sin datos reales. */}
          <ul aria-hidden className="space-y-1 rounded-2xl bg-sidebar-foreground/6 p-2 ring-1 ring-sidebar-foreground/10">
            {PREVIEW.map(({ modality, study, status, active }) => (
              <li key={modality} className="flex items-center gap-4 rounded-xl bg-sidebar-foreground/4 px-3 py-3.5">
                <span className="w-6 text-sm text-sidebar-foreground/70">{modality}</span>
                <span className={`h-8 w-0.75 rounded-full ${active ? "bg-sidebar-foreground" : "bg-sidebar-foreground/25"}`} />
                <span className="flex-1 truncate text-sm font-medium">{study}</span>
                <span className="text-xs text-sidebar-foreground/70">{status}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-sidebar-foreground/60">
          © {new Date().getFullYear()} {brand.name}
        </p>
      </section>

      <header className="px-6 pt-[max(1.25rem,env(safe-area-inset-top))] pb-12 text-sidebar-foreground lg:hidden">
        <BrandMark name={brand.name} />
      </header>

      <main className="-mt-6 flex flex-1 justify-center rounded-t-3xl bg-background px-6 pt-8 pb-8 sm:px-10 lg:mt-0 lg:items-center lg:rounded-none lg:py-12">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
