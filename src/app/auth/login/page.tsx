import type { Metadata } from "next";

import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Inicio de sesión" };

export default function LoginPage() {
  return (
    <>
      <h2 className="mb-8 text-center text-3xl font-bold">Iniciar sesión</h2>
      <LoginForm />
    </>
  );
}
