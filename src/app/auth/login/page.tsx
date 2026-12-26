import type { Metadata } from "next";

import { AuthHeading } from "@/components/auth/auth-heading";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Inicio de sesión" };

export default function LoginPage() {
  return (
    <>
      <AuthHeading title="Iniciar sesión" description="Ingresar con el correo electrónico y la contraseña de la cuenta." />
      <LoginForm />
    </>
  );
}
