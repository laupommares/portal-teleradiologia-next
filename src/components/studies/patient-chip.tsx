import { Icon } from "@/components/ui/icon";

export function PatientChip({ name }: { name: string }) {
  return (
    <div className="mb-4 mt-1 inline-flex items-center gap-2 rounded-full bg-accent/10 px-3 py-1 text-sm text-primary">
      <Icon name="person" className="text-base" />
      <span>{name}</span>
    </div>
  );
}
