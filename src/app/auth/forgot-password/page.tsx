import type { Metadata } from "next";
import Link from "next/link";

import { AuthHeading } from "@/components/auth/auth-heading";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthHeading title="Recuperar contraseña" description="Se enviará un enlace al correo electrónico de la cuenta para restablecer la contraseña." />
      <ForgotPasswordForm />
      <div className="mt-8 text-center text-sm text-muted-foreground">
        <Link href="/auth/login" className="font-semibold underline-offset-4 hover:underline">
          Volver al inicio de sesión
        </Link>
      </div>
    </>
  );
}
