import { redirect } from "next/navigation";

import { getActor } from "@/server/session";

export default async function AuthLayout({ children }: LayoutProps<"/auth">) {
  if (await getActor()) redirect("/");
  return (
    <div className="flex h-screen bg-background font-poppins text-primary">
      <div className="login-panel h-full max-lg:hidden lg:w-1/2" />
      <div className="flex h-full w-full items-center justify-center bg-transparent max-lg:absolute lg:w-1/2 lg:bg-background">
        <div className="w-full rounded-lg bg-white p-8 shadow-lg max-lg:m-16 max-sm:m-2 max-sm:w-76 sm:w-105 lg:w-120 lg:p-10">{children}</div>
      </div>
    </div>
  );
}
