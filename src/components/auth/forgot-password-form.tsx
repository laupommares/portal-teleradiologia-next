"use client";

import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";

import { forgotPassword } from "@/app/actions/auth";
import { AlertMessage } from "@/components/ui/alert-message";
import { Button } from "@/components/ui/button";
import { EmailField } from "@/components/ui/field";
import { useAction } from "@/components/ui/use-action";

export function ForgotPasswordForm() {
  const router = useRouter();
  const { pending, errors, run } = useAction();
  const [email, setEmail] = useState("");

  function submit(event: SubmitEvent) {
    event.preventDefault();
    run(() => forgotPassword(email), { onSuccess: () => router.push("/auth/login") });
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      <EmailField
        label="Correo electrónico"
        name="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={errors.email}
      />
      <AlertMessage message={errors.form} />
      <Button type="submit" size="lg" loading={pending} className="mt-1 w-full">
        Enviar enlace
      </Button>
    </form>
  );
}
