import Link from "next/link";

import type { DashboardStats, Role } from "@/lib/types";

import { Icon } from "./ui/icon";

type CardProps = { href?: string; icon: string; count: number; label: string; color?: string };

function Card({ href, icon, count, label, color = "bg-accent hover:bg-hover" }: CardProps) {
  const content = (
    <>
      <Icon name={icon} className="text-5xl! text-white" />
      <p className="text-3xl font-bold">{count}</p>
      <h3 className="mb-2 font-semibold lg:text-lg">{label}</h3>
    </>
  );
  const classes = "flex w-full max-w-md flex-col items-center justify-center gap-4 rounded-lg py-6 text-white shadow-md transition lg:px-4";
  return href ? (
    <Link href={href} className={`${classes} ${color}`}>
      {content}
    </Link>
  ) : (
    <div className={`${classes} cursor-default bg-accent`}>{content}</div>
  );
}

export function Dashboard({ role, stats }: { role: Role; stats: DashboardStats }) {
  const isAdmin = role === "admin";
  const list = isAdmin ? "/admin/studies" : "/studies";
  return (
    <div className="mx-4 my-8 space-y-4 bg-background lg:mx-8">
      <div className={`grid grid-cols-1 place-items-center gap-4 sm:grid-cols-2 ${isAdmin ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {isAdmin && <Card href={`${list}?status=unassigned`} icon="error" count={stats.unassigned} label="Sin asignar" color="bg-status-pink hover:bg-status-pink-hover" />}
        <Card href={`${list}?status=uninformed`} icon="notification_important" count={stats.uninformed} label="Asignados" color="bg-warning hover:bg-warning-hover" />
        <Card href={`${list}?status=informed`} icon="check_circle" count={stats.informed} label="Informados" color="bg-success hover:bg-success-hover" />
        {isAdmin ? (
          <Card href={`${list}?status=rejected`} icon="cancel" count={stats.rejected} label="Rechazados" color="bg-error hover:bg-error-hover" />
        ) : (
          <Card href={list} icon="add" count={stats.total} label="Total" />
        )}
      </div>
      {isAdmin && (
        <div className="flex flex-wrap justify-center gap-4">
          <Card href={list} icon="functions" count={stats.total} label="Total" />
          <Card icon="history" count={stats.historicTotal} label="Total histórico" />
        </div>
      )}
    </div>
  );
}
