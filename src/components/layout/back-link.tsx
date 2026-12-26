import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function BackLink({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className="-ml-2 inline-flex h-8 items-center gap-1.5 self-start rounded-lg px-2 text-sm font-medium transition-colors hover:bg-muted">
      <ArrowLeft className="size-4" />
      {children}
    </Link>
  );
}
