import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

import { Icon } from "./icon";

const COLORS = {
  accent: "bg-accent text-white hover:bg-hover",
  error: "bg-error text-white hover:bg-error-hover",
};
const OUTLINE = {
  accent: "bg-transparent text-accent border border-accent hover:bg-gray-100 hover:text-hover",
  gray: "bg-transparent text-secondary border border-hover hover:bg-gray-100",
};
const SIZES = {
  md: "h-control px-4 text-sm rounded-control",
  lg: "h-control-lg px-6 text-base rounded-control",
};

type Props = {
  color?: "accent" | "error" | "outline" | "gray";
  size?: keyof typeof SIZES;
  icon?: string;
  loading?: boolean;
  href?: string;
  children: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export function Button({ color = "accent", size = "md", icon, loading = false, href, children, className = "", disabled, type = "button", ...rest }: Props) {
  const tone = color === "outline" ? OUTLINE.accent : color === "gray" ? OUTLINE.gray : COLORS[color];
  const classes = `relative font-medium font-poppins transition-all duration-200 inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-default ${SIZES[size]} ${tone} ${className}`;
  const label = (
    <span className={`inline-flex items-center gap-2 ${loading ? "invisible" : ""}`}>
      {icon && <Icon name={icon} className="text-base" />}
      {children}
    </span>
  );

  if (href) {
    return (
      <Link href={href} className={classes}>
        {label}
      </Link>
    );
  }

  return (
    <button type={type} disabled={disabled || loading} className={`${classes} ${loading ? "cursor-progress!" : ""}`} {...rest}>
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.4 0 0 5.4 0 12h4z" />
          </svg>
        </span>
      )}
      {label}
    </button>
  );
}
