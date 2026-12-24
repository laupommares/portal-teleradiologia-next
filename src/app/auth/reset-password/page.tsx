import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { account } from "@/server/services";

export const metadata: Metadata = { title: "Restablecer contraseña", referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/auth/reset-password">) {
  const { hash } = await searchParams;
  if (typeof hash !== "string" || !(await account.isResetTokenValid(hash))) redirect("/auth/login");
  return (
    <>
      <h2 className="mb-6 text-center text-3xl font-bold">Restablecer contraseña</h2>
      <ResetPasswordForm hash={hash} />
      <div className="mt-4 text-center">
        <Link href="/auth/login" className="text-accent hover:underline">
          Volver al inicio de sesión
        </Link>
      </div>
    </>
  );
}
