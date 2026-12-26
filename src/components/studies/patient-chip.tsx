import { UserRound } from "lucide-react";

export function PatientChip({ name }: { name: string }) {
  return (
    <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-sm font-medium text-accent-foreground">
      <UserRound className="size-3.5" />
      <span>{name}</span>
    </div>
  );
}
