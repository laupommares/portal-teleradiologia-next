"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";

import { login } from "@/app/actions/auth";
import { AlertMessage } from "@/components/ui/alert-message";
import { Button } from "@/components/ui/button";
import { Field, PasswordField } from "@/components/ui/field";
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
    <form onSubmit={submit} className="font-sans font-light text-secondary">
      <div className="space-y-4">
        <Field
          label="Correo electrónico"
          type="email"
          name="email"
          autoComplete="username"
          placeholder="nombre@ejemplo.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          labelClassName="mb-2 block"
          className="h-control-lg w-full rounded-lg border border-gray px-4"
        />
        <PasswordField
          label="Contraseña"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aside={
            <Link href="/auth/forgot-password" className="whitespace-nowrap text-[13px] font-medium text-accent hover:underline">
              ¿Olvidaste tu contraseña?
            </Link>
          }
        />
        <AlertMessage message={errors.form} />
      </div>
      <div className="mt-4 text-sm">
        <label className="flex cursor-pointer items-center">
          <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} className="custom-checkbox mr-2" />
          Mantener la sesión iniciada
        </label>
        <Button type="submit" size="lg" loading={pending} className="mt-4 w-full">
          Iniciar sesión
        </Button>
      </div>
    </form>
  );
}
