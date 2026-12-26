import { ChevronRight, History, Layers, type LucideIcon } from "lucide-react";
import Link from "next/link";

import type { DashboardStats, Role } from "@/lib/types";

import { STATUS_STYLE } from "./studies/status-style";
import { Card } from "./ui/card";
import { ToneIcon, type Tone } from "./ui/tone-icon";

type StatProps = { href?: string; icon: LucideIcon; tone?: Tone; count: number; label: string };

function Stat({ href, icon, tone, count, label }: StatProps) {
  return (
    <Card className={`relative flex flex-col gap-3 p-4 sm:p-6 ${href ? "transition-colors has-[a:hover]:bg-muted/40" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-sm text-muted-foreground">
          {href ? (
            <Link href={href} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:ring-0 focus-visible:after:ring-3 focus-visible:after:ring-ring/50">
              {label}
            </Link>
          ) : (
            label
          )}
        </h2>
        <ToneIcon icon={icon} tone={tone} />
      </div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-3xl font-semibold tabular-nums">{count}</p>
        {href && <ChevronRight className="size-5 shrink-0 text-muted-foreground" />}
      </div>
    </Card>
  );
}

export function Dashboard({ role, stats }: { role: Role; stats: DashboardStats }) {
  const isAdmin = role === "admin";
  const list = isAdmin ? "/admin/studies" : "/studies";
  return (
    <>
      <div className={`grid grid-cols-2 gap-4 sm:gap-6 ${isAdmin ? "xl:grid-cols-4" : "lg:grid-cols-3"}`}>
        {isAdmin && <Stat href={`${list}?status=unassigned`} {...STATUS_STYLE.unassigned} count={stats.unassigned} label="Sin asignar" />}
        <Stat href={`${list}?status=uninformed`} {...STATUS_STYLE.uninformed} count={stats.uninformed} label="Asignados" />
        <Stat href={`${list}?status=informed`} {...STATUS_STYLE.informed} count={stats.informed} label="Informados" />
        {isAdmin ? (
          <Stat href={`${list}?status=rejected`} {...STATUS_STYLE.rejected} count={stats.rejected} label="Rechazados" />
        ) : (
          <Stat href={list} icon={Layers} count={stats.total} label="Total" />
        )}
      </div>
      {isAdmin && (
        <div className="grid grid-cols-2 gap-4 sm:gap-6">
          <Stat href={list} icon={Layers} count={stats.total} label="Total" />
          <Stat icon={History} count={stats.historicTotal} label="Total histórico" />
        </div>
      )}
    </>
  );
}
