import type { ButtonHTMLAttributes, Ref } from "react";

import { Icon, Spinner } from "./icon";

const VARIANTS = {
  solid: {
    accent: "bg-accent text-white hover:bg-hover disabled:hover:bg-accent",
    error: "bg-error text-white hover:bg-error-hover disabled:hover:bg-error",
    gray: "bg-gray-soft text-primary hover:bg-gray-hover",
  },
  soft: {
    accent: "border border-gray-200 bg-white text-accent hover:bg-accent-soft hover:border-accent disabled:hover:bg-white disabled:hover:border-gray-200",
    error: "border border-gray-200 bg-white text-error hover:bg-error-soft hover:border-error disabled:hover:bg-white disabled:hover:border-gray-200",
    gray: "border border-gray-200 bg-white text-secondary hover:text-primary",
  },
  bare: {
    accent: "text-accent hover:text-hover disabled:hover:text-accent",
    error: "text-error hover:text-error-hover disabled:hover:text-error",
    gray: "text-secondary hover:text-primary",
  },
};
const SIZES = {
  auto: "rounded-control",
  sm: "h-control-sm w-control-sm rounded-control-sm",
  md: "h-control w-control rounded-control",
};

type Props = {
  icon: string;
  label?: string;
  color?: "accent" | "error" | "gray";
  size?: keyof typeof SIZES;
  variant?: keyof typeof VARIANTS;
  loading?: boolean;
  href?: string;
  newTab?: boolean;
  ref?: Ref<HTMLButtonElement>;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export function IconButton({ icon, label, color = "accent", size = "md", variant = "soft", loading = false, href, newTab, disabled, ref, ...rest }: Props) {
  const iconSize = size === "sm" ? "text-[20px]!" : "text-[24px]!";
  const classes = `group relative inline-flex items-center justify-center transition-colors duration-200 cursor-pointer disabled:cursor-default disabled:opacity-50 ${SIZES[size]} ${VARIANTS[variant][color]}`;
  const content = (
    <>
      {loading ? <Spinner className={iconSize} /> : <Icon name={icon} className={iconSize} />}
      {label && !disabled && <span className="tooltip z-[9999] font-normal">{label}</span>}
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
