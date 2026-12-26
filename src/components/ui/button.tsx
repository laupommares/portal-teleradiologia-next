import { Loader2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const VARIANTS = {
  primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
  outline: "border-border bg-background hover:bg-muted",
  /** Secundaria apoyada en el fondo de la página, donde `outline` se perdería. */
  surface: "bg-card shadow-soft hover:bg-muted",
  ghost: "hover:bg-muted",
  accent: "bg-accent text-accent-foreground hover:bg-accent/70",
  destructive: "bg-destructive/10 text-destructive hover:bg-destructive/20",
};
const SIZES = {
  sm: "h-11 px-2.5 sm:h-8",
  md: "h-11 px-3 sm:h-9",
  lg: "h-12 px-4 text-base font-semibold sm:h-11 sm:text-sm",
};

type Props = {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  icon?: LucideIcon;
  loading?: boolean;
  href?: string;
  /** Archivo que sirve una ruta: enlace común, sin navegación del cliente. */
  file?: boolean;
  children: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export function Button({ variant = "primary", size = "md", icon: Icon, loading = false, href, file = false, children, className = "", disabled, type = "button", ...rest }: Props) {
  const classes = `inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-transparent text-sm font-medium whitespace-nowrap transition-all select-none focus-visible:border-ring active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 ${SIZES[size]} ${VARIANTS[variant]} ${className}`;
  const content = (
    <>
      {loading ? <Loader2 className="animate-spin" /> : Icon && <Icon />}
      {children}
    </>
  );

  if (href && !disabled) {
    return file ? (
      <a href={href} className={classes}>
        {content}
      </a>
    ) : (
      <Link href={href} className={classes}>
        {content}
      </Link>
    );
  }

  return (
    <button type={type} disabled={disabled || loading} className={classes} {...rest}>
      {content}
    </button>
  );
}
