"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";

import { AlertMessage } from "./alert-message";
import { Icon } from "./icon";

type Props = { label: ReactNode; error?: string; labelClassName?: string } & InputHTMLAttributes<HTMLInputElement>;

export function Field({ label, error, labelClassName = "mb-1 block text-sm font-medium", className = "w-full rounded-lg border border-gray px-4 py-2", ...input }: Props) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={labelClassName}>
        {label}
      </label>
      <input id={id} className={className} {...input} />
      <AlertMessage message={error} className="mt-1" />
    </div>
  );
}

export function PasswordField({ label, error, labelClassName = "mb-2 block", aside, className = "h-control-lg w-full rounded-lg border border-gray px-4 pr-12", ...input }: Props & { aside?: ReactNode }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className={labelClassName}>
          {label}
        </label>
        {aside}
      </div>
      <div className="relative">
        <input id={id} type={visible ? "text" : "password"} className={className} {...input} />
        <button type="button" tabIndex={-1} onClick={() => setVisible(!visible)} className="absolute right-4 top-1/2 flex -translate-y-1/2 cursor-pointer">
          <Icon name={visible ? "visibility_off" : "visibility"} className="text-xl!" />
        </button>
      </div>
      <AlertMessage message={error} className="mt-1" />
    </div>
  );
}
