import { Loader2, type LucideIcon } from "lucide-react";
import type { ButtonHTMLAttributes, Ref } from "react";

const VARIANTS = {
  ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
  outline: "border border-border bg-background hover:bg-muted",
  destructive: "text-muted-foreground hover:bg-destructive/10 hover:text-destructive",
};

type Props = {
  icon: LucideIcon;
  label: string;
  variant?: keyof typeof VARIANTS;
  loading?: boolean;
  /** Sin globo de ayuda: el nombre queda solo para lectores de pantalla. */
  quiet?: boolean;
  href?: string;
  newTab?: boolean;
  ref?: Ref<HTMLButtonElement>;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export function IconButton({ icon: Icon, label, variant = "ghost", loading = false, quiet = false, href, newTab, disabled, ref, ...rest }: Props) {
  const classes = `group relative inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors disabled:pointer-events-none disabled:opacity-50 sm:size-9 ${VARIANTS[variant]}`;
  const content = (
    <>
      {loading ? <Loader2 className="size-4 animate-spin" /> : <Icon className="size-4" />}
      <span className={quiet || disabled ? "sr-only" : "tooltip bottom-full left-1/2 mb-1.5 -translate-x-1/2"}>{label}</span>
    </>
  );

  if (href && !disabled) {
    return (
      <a href={href} className={classes} {...(newTab ? { target: "_blank", rel: "noopener" } : {})}>
        {content}
      </a>
    );
  }

  return (
    <button ref={ref} type="button" disabled={disabled || loading} className={classes} {...rest}>
      {content}
    </button>
  );
}
