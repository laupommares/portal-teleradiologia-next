import { CircleAlert, CircleCheck, Info, OctagonX, type LucideIcon } from "lucide-react";

export type AlertType = "success" | "info" | "error";

export const TOAST_STYLES: Record<AlertType, { icon: LucideIcon; className: string; timeout: number }> = {
  success: { icon: CircleCheck, className: "bg-success/15 text-success", timeout: 4000 },
  info: { icon: Info, className: "bg-accent text-accent-foreground", timeout: 4000 },
  error: { icon: OctagonX, className: "bg-destructive/15 text-destructive", timeout: 0 },
};

const INLINE: Record<AlertType, { icon: LucideIcon; className: string }> = {
  success: { icon: CircleCheck, className: "text-success" },
  info: { icon: Info, className: "text-muted-foreground" },
  error: { icon: CircleAlert, className: "text-destructive" },
};

export function AlertMessage({ type = "error", message, className = "" }: { type?: AlertType; message?: string | null; className?: string }) {
  if (!message) return null;
  const { icon: Icon, className: color } = INLINE[type];
  return (
    <p className={`flex items-start gap-1.5 text-sm ${color} ${className}`}>
      <span className="flex h-[1lh] shrink-0 items-center">
        <Icon className="size-3.5" />
      </span>
      <span>{message}</span>
    </p>
  );
}
