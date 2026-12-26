"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";

import { login } from "@/app/actions/auth";
import { AlertMessage } from "@/components/ui/alert-message";
import { Button } from "@/components/ui/button";
import { CHECKBOX, EmailField, PasswordField } from "@/components/ui/field";
import { useAction } from "@/components/ui/use-action";

export function LoginForm() {
  const router = useRouter();
  const { pending, errors, run } = useAction();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    run(() => login({ email, password, remember }), { onSuccess: () => router.replace("/") });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <EmailField label="Correo electrónico" name="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} />
      <PasswordField
        label="Contraseña"
        name="password"
        autoComplete="current-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        aside={
          <Link href="/auth/forgot-password" className="-my-1 self-end rounded-md py-1 text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline">
            ¿Olvidaste tu contraseña?
          </Link>
        }
      />
      <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
        <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} className={CHECKBOX} />
        Mantener la sesión iniciada
      </label>
      <AlertMessage message={errors.form} className="rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2.5" />
      <Button type="submit" size="lg" loading={pending} className="mt-1 w-full">
        Iniciar sesión
      </Button>
    </form>
  );
}
