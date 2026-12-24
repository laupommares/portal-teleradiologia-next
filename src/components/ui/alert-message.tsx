import { Icon } from "./icon";

export type AlertType = "success" | "info" | "error";

export const ALERT_STYLES: Record<AlertType, { text: string; border: string; icon: string; timeout: number }> = {
  success: { text: "text-accent", border: "border-l-accent", icon: "check_circle", timeout: 4000 },
  info: { text: "text-accent", border: "border-l-accent", icon: "info", timeout: 4000 },
  error: { text: "text-error", border: "border-l-error", icon: "error", timeout: 0 },
};

export function AlertMessage({ type = "error", message, className = "" }: { type?: AlertType; message?: string | null; className?: string }) {
  if (!message) return null;
  const style = ALERT_STYLES[type];
  return (
    <p className={`flex items-start gap-1 text-sm ${style.text} ${className}`}>
      <Icon name={style.icon} className="text-base! leading-5" />
      <span>{message}</span>
    </p>
  );
}
