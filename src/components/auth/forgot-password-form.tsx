"use client";

import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";

import { forgotPassword } from "@/app/actions/auth";
import { AlertMessage } from "@/components/ui/alert-message";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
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
    <form noValidate onSubmit={submit} className="space-y-5 font-sans font-light text-secondary">
      <Field
        label="Correo electrónico"
        type="email"
        name="email"
        placeholder="nombre@ejemplo.com"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={errors.email}
        labelClassName="mb-2 block"
        className="h-control-lg w-full rounded-lg border border-gray px-4"
      />
      <AlertMessage message={errors.form} />
      <Button type="submit" size="lg" loading={pending} className="mt-4 w-full">
        Enviar enlace
      </Button>
    </form>
  );
}
