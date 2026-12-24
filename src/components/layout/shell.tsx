"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { logout } from "@/app/actions/auth";
import { Icon } from "@/components/ui/icon";
import { NAV_ITEMS } from "@/lib/navigation";
import { initials } from "@/lib/patient-name";
import { ROLE_LABELS, type NotificationItem, type Viewer } from "@/lib/types";

import { NotificationBell } from "./notification-bell";

type Props = { viewer: Viewer; notifications: NotificationItem[]; sidebarOpen: boolean; children: ReactNode };

export function Shell({ viewer, notifications, sidebarOpen, children }: Props) {
  const [open, setOpen] = useState(sidebarOpen);
  const displayName = viewer.role === "admin" ? viewer.clinicName : `${viewer.firstName} ${viewer.lastName}`;
  const badge = viewer.role === "admin" ? initials(...viewer.clinicName.split(" ")) : initials(viewer.firstName, viewer.lastName);

  function toggle() {
    setOpen(!open);
    document.cookie = `sidebar=${open ? 0 : 1}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <MobileMenu viewer={viewer} name={displayName} />
      <Sidebar viewer={viewer} name={displayName} badge={badge} open={open} onToggle={toggle} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40">
          <div className="relative mr-2 mt-2 flex justify-end gap-2">
            <NotificationBell initial={notifications} />
            <UserMenu viewer={viewer} name={displayName} badge={badge} />
          </div>
        </header>
        <main className={`flex-1 overflow-y-auto bg-background ${open ? "md:ml-[236px]" : "md:ml-[86px]"}`}>{children}</main>
      </div>
    </div>
  );
}

function MobileMenu({ viewer, name }: { viewer: Viewer; name: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  return (
    <div className="absolute top-0 z-50 md:hidden">
      <div className="m-2 h-[70px] overflow-hidden rounded-4xl bg-white px-4 py-2">
        <button type="button" onClick={() => setOpen(!open)} className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-4xl bg-accent text-white shadow-sm">
          <Icon name="menu" className="text-xl" />
        </button>
      </div>
      {open && (
        <div className="fade-enter fixed left-4 right-4 top-20 z-40 space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-lg">
          <h3 className="text-center text-lg font-semibold text-primary">{name}</h3>
          <ul className="space-y-3 text-primary">
            {NAV_ITEMS[viewer.role].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-all hover:bg-hover hover:text-white ${pathname === item.href ? "font-bold text-accent" : "text-primary"}`}
                >
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Sidebar({ viewer, name, badge, open, onToggle }: { viewer: Viewer; name: string; badge: string; open: boolean; onToggle: () => void }) {
  const pathname = usePathname();
  return (
    <nav className={`fixed inset-y-0 left-0 z-50 m-2 hidden rounded-4xl bg-white pt-24 font-poppins shadow-lg transition-all duration-300 md:block ${open ? "w-[220px]" : "w-[70px]"}`}>
      <div className={`mb-8 flex items-center gap-2 ${open ? "px-4" : "justify-center"}`}>
        <Avatar text={badge} />
        {open && <span className={`text-sm font-semibold text-primary ${viewer.role === "medico" ? "max-w-[128px] uppercase" : ""}`}>{name}</span>}
      </div>
      <ul className="my-8 w-full space-y-2 text-primary">
        {NAV_ITEMS[viewer.role].map((item) => (
          <li key={item.href} className={`group mx-2 flex h-12 cursor-pointer items-center rounded-lg px-3 transition-all hover:bg-hover ${open ? "" : "relative justify-center"}`}>
            <Link
              href={item.href}
              className={`flex w-full items-center py-2 transition-all group-hover:text-white ${open ? "" : "justify-center"} ${pathname === item.href ? "font-bold text-accent" : "text-primary"}`}
            >
              <Icon name={item.icon} className="w-6" />
              {open && <span className="ml-3 pt-1">{item.label}</span>}
            </Link>
            {!open && <div className="tooltip-sidebar">{item.label}</div>}
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onToggle}
        className={`absolute bottom-0 mb-4 flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl bg-accent text-white shadow-sm transition-colors hover:bg-hover ${open ? "right-0 mr-4" : "left-1/2 -translate-x-1/2"}`}
      >
        <Icon name={open ? "chevron_left" : "chevron_right"} />
      </button>
    </nav>
  );
}

function Avatar({ text }: { text: string }) {
  return <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent font-semibold uppercase text-white">{text}</div>;
}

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

  const itemClass = "block w-full cursor-pointer px-4 py-2 text-left text-sm text-primary transition-colors hover:bg-hover hover:text-white";

  return (
    <div ref={root} className="flex items-center justify-end space-x-4 rounded-[50px] bg-white px-6 py-3 shadow-md">
      <div className="hidden flex-col justify-center text-right leading-tight sm:flex">
        <span className="text-sm font-semibold text-primary">{name}</span>
        <span className="text-xs text-secondary">{ROLE_LABELS[viewer.role]}</span>
      </div>
      <div className="relative">
        <button
          type="button"
          data-user-menu
          onClick={() => setOpen(!open)}
          className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-gray bg-accent text-sm font-semibold uppercase text-white"
        >
          {badge}
        </button>
        {open && (
          <div className="fade-enter absolute right-0 z-50 mt-4 w-44 overflow-hidden rounded-xl border border-gray bg-white shadow-md">
            <Link href="/user-profile" onClick={() => setOpen(false)} className={itemClass}>
              Perfil
            </Link>
            <button
              type="button"
              className={itemClass}
              onClick={async () => {
                await logout();
                router.replace("/auth/login");
                router.refresh();
              }}
            >
              Cerrar sesión
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
