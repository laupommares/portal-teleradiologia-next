import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthHeading } from "@/components/auth/auth-heading";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { PASSWORD_REQUIREMENTS } from "@/lib/password";
import { account } from "@/server/services";

export const metadata: Metadata = { title: "Restablecer contraseña", referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/auth/reset-password">) {
  const { hash } = await searchParams;
  if (typeof hash !== "string" || !(await account.isResetTokenValid(hash))) redirect("/auth/login");
  return (
    <>
      <AuthHeading title="Restablecer contraseña" description={PASSWORD_REQUIREMENTS} />
      <ResetPasswordForm hash={hash} />
      <div className="mt-8 text-center text-sm text-muted-foreground">
        <Link href="/auth/login" className="font-semibold underline-offset-4 hover:underline">
          Volver al inicio de sesión
        </Link>
      </div>
    </>
  );
}
