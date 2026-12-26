"use client";

import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";

import { AlertMessage } from "./alert-message";

const CONTROL = "w-full min-w-0 rounded-lg border border-input bg-transparent text-base transition-colors placeholder:text-muted-foreground focus-visible:border-ring disabled:opacity-50 md:text-sm";

export const INPUT = `${CONTROL} h-11 px-3 sm:h-9`;
export const TEXTAREA = `${CONTROL} resize-none px-3 py-2`;
export const LABEL = "block text-sm leading-none font-medium select-none";
export const CHECKBOX = "size-4 shrink-0 cursor-pointer accent-primary disabled:cursor-default disabled:opacity-50";

const ICON = "pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground";
const WITH_ICON = `${CONTROL} h-12 pl-9 sm:h-11`;

type Props = { label: ReactNode; error?: string } & InputHTMLAttributes<HTMLInputElement>;

export function Field({ label, error, ...input }: Props) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <input id={id} className={INPUT} {...input} />
      <AlertMessage message={error} />
    </div>
  );
}

/** Correo de las pantallas de acceso, con ícono y más alto. */
export function EmailField({ label, error, ...input }: Props) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <div className="relative">
        <Mail className={ICON} />
        <input id={id} type="email" placeholder="nombre@ejemplo.com" className={`${WITH_ICON} pr-3`} {...input} />
      </div>
      <AlertMessage message={error} />
    </div>
  );
}

export function PasswordField({ label, error, aside, ...input }: Props & { aside?: ReactNode }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const Toggle = visible ? EyeOff : Eye;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <div className="relative">
        <Lock className={ICON} />
        <input id={id} type={visible ? "text" : "password"} className={`${WITH_ICON} pr-11`} {...input} />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
        >
          <Toggle className="size-4" />
          <span className="sr-only">{visible ? "Ocultar" : "Mostrar"}</span>
        </button>
      </div>
      <AlertMessage message={error} />
      {aside}
    </div>
  );
}
