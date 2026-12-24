"use client";

import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";

import { resetPassword } from "@/app/actions/auth";
import { AlertMessage } from "@/components/ui/alert-message";
import { Button } from "@/components/ui/button";
import { PasswordField } from "@/components/ui/field";
import { useAction } from "@/components/ui/use-action";
import { PASSWORD_REQUIREMENTS } from "@/lib/password";

export function ResetPasswordForm({ hash }: { hash: string }) {
  const router = useRouter();
  const { pending, errors, run } = useAction();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");

  function submit(event: SubmitEvent) {
    event.preventDefault();
    run(() => resetPassword({ hash, password, confirmation }), { onSuccess: () => router.push("/auth/login") });
  }

  return (
    <form onSubmit={submit} className="space-y-5 font-sans font-light text-secondary">
      <PasswordField label="Nueva contraseña" name="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} error={errors.password} />
      <PasswordField
        label="Confirmar contraseña"
        name="confirmation"
        autoComplete="new-password"
        value={confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
        error={errors.confirmation}
      />
      <AlertMessage message={errors.form} />
      <AlertMessage type="info" message={PASSWORD_REQUIREMENTS} className="rounded-md bg-background p-3" />
      <Button type="submit" size="lg" loading={pending} className="mt-4 w-full">
        Restablecer contraseña
      </Button>
    </form>
  );
}
