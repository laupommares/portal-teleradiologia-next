import type { Metadata } from "next";
import Link from "next/link";

import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h2 className="pb-4 text-center text-3xl font-bold">Recuperar contraseña</h2>
      <h3 className="pb-4 font-sans text-base font-light text-secondary">Se enviará un enlace al correo electrónico de la cuenta para restablecer la contraseña.</h3>
      <ForgotPasswordForm />
      <div className="mt-4 text-center">
        <Link href="/auth/login" className="text-accent hover:underline">
          Volver al inicio de sesión
        </Link>
      </div>
    </>
  );
}
