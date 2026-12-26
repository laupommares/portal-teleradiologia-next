"use client";

import { ChevronLeft, ChevronRight, LogOut, Menu, UserRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { logout } from "@/app/actions/auth";
import { Avatar } from "@/components/ui/avatar";
import { NAV_ITEMS } from "@/lib/navigation";
import { initials } from "@/lib/patient-name";
import { ROLE_LABELS, type NotificationItem, type Role, type Viewer } from "@/lib/types";

import { BrandMark } from "./brand-mark";
import { NotificationBell } from "./notification-bell";

type Props = { brandName: string; viewer: Viewer; notifications: NotificationItem[]; sidebarOpen: boolean; children: ReactNode };

export function Shell({ brandName, viewer, notifications, sidebarOpen, children }: Props) {
  const [open, setOpen] = useState(sidebarOpen);
  const displayName = viewer.role === "admin" ? viewer.clinicName : `${viewer.firstName} ${viewer.lastName}`;
  const badge = viewer.role === "admin" ? initials(...viewer.clinicName.split(" ")) : initials(viewer.firstName, viewer.lastName);

  function toggle() {
    setOpen(!open);
    document.cookie = `sidebar=${open ? 0 : 1}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <div className="flex min-h-svh">
      <Sidebar brandName={brandName} role={viewer.role} open={open} onToggle={toggle} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b bg-background/80 px-4 backdrop-blur-md sm:px-6">
          <MobileMenu brandName={brandName} role={viewer.role} />
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <NotificationBell initial={notifications} />
            <div className="mx-1 hidden h-8 w-px bg-border sm:block" />
            <UserMenu viewer={viewer} name={displayName} badge={badge} />
          </div>
        </header>
        <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}

function NavLinks({ role, compact = false, onNavigate }: { role: Role; compact?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <ul className="flex flex-col gap-1">
      {NAV_ITEMS[role].map(({ href, label, icon: Icon }) => (
        <li key={href}>
          <Link
            href={href}
            onClick={onNavigate}
            className={`group relative flex h-11 items-center gap-3 rounded-lg text-sm transition-colors lg:h-10 ${compact ? "justify-center" : "px-3"} ${
              pathname === href
                ? "bg-sidebar-foreground/15 font-semibold text-sidebar-foreground"
                : "font-medium text-sidebar-foreground/70 hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground"
            }`}
          >
            <Icon className="size-4 shrink-0" />
            <span className={compact ? "tooltip top-1/2 left-full ml-3 -translate-y-1/2" : ""}>{label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function MobileMenu({ brandName, role }: { brandName: string; role: Role }) {
  const [open, setOpen] = useState(false);
  const Toggle = open ? X : Menu;
  return (
    <div className="flex min-w-0 items-center gap-2 lg:hidden">
      <button
        type="button"
        data-mobile-menu
        onClick={() => setOpen(!open)}
        className="-ml-2 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-muted"
      >
        <Toggle className="size-5" />
        <span className="sr-only">{open ? "Cerrar menú" : "Abrir menú"}</span>
      </button>
      <BrandMark name={brandName} />
      {open && (
        <div className="absolute inset-x-0 top-16 max-h-[calc(100svh-4rem)] animate-fade overflow-y-auto bg-sidebar px-4 py-6 text-sidebar-foreground shadow-overlay sm:px-6">
          <NavLinks role={role} onNavigate={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}

function Sidebar({ brandName, role, open, onToggle }: { brandName: string; role: Role; open: boolean; onToggle: () => void }) {
  const Toggle = open ? ChevronLeft : ChevronRight;
  return (
    <nav
      className={`sticky top-0 z-40 hidden h-svh shrink-0 flex-col bg-sidebar pt-9 pb-6 text-sidebar-foreground transition-[width] duration-200 lg:flex [@media(max-height:480px)]:py-4 ${open ? "w-64 px-4" : "w-18 px-3"}`}
    >
      <div className={`mb-12 flex [@media(max-height:480px)]:mb-4 ${open ? "px-3" : "justify-center"}`}>
        <BrandMark name={brandName} compact={!open} />
      </div>
      <NavLinks role={role} compact={!open} />
      <button
        type="button"
        onClick={onToggle}
        className={`mt-auto flex size-10 cursor-pointer items-center justify-center rounded-lg text-sidebar-foreground/70 transition-colors hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground ${open ? "self-end" : "self-center"}`}
      >
        <Toggle className="size-4" />
        <span className="sr-only">{open ? "Contraer el menú" : "Expandir el menú"}</span>
      </button>
    </nav>
  );
}

const MENU_ITEM = "flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-sm transition-colors hover:bg-muted sm:min-h-8";

function UserMenu({ viewer, name, badge }: { viewer: Viewer; name: string; badge: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => !root.current?.contains(event.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        data-user-menu
        onClick={() => setOpen(!open)}
        className="flex cursor-pointer items-center gap-3 rounded-lg p-1.5 transition-colors hover:bg-muted sm:pl-3"
      >
        <span className="hidden max-w-56 text-right sm:block">
          <span className="block truncate text-sm leading-tight font-semibold">{name}</span>
          <span className="block text-[10px] font-medium tracking-wide text-muted-foreground uppercase">{ROLE_LABELS[viewer.role]}</span>
        </span>
        <Avatar text={badge} />
      </button>
      {open && (
        <div className="absolute top-full right-0 z-50 mt-2 w-56 animate-fade rounded-xl bg-popover p-1.5 shadow-overlay">
          <div className="px-2.5 py-2 sm:hidden">
            <p className="truncate text-sm font-semibold">{name}</p>
            <p className="text-xs text-muted-foreground">{ROLE_LABELS[viewer.role]}</p>
          </div>
          <Link href="/user-profile" onClick={() => setOpen(false)} className={MENU_ITEM}>
            <UserRound className="size-4 text-muted-foreground" />
            Perfil
          </Link>
          <div className="my-1 h-px bg-border" />
          <button
            type="button"
            className={MENU_ITEM}
            onClick={async () => {
              await logout();
              router.replace("/auth/login");
              router.refresh();
            }}
          >
            <LogOut className="size-4 text-muted-foreground" />
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}
