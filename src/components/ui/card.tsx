import type { ReactNode } from "react";

export function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`min-w-0 animate-rise rounded-2xl bg-card text-sm shadow-float ${className}`}>{children}</div>;
}
