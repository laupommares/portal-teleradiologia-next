"use client";

import { retryJob } from "@/app/actions/queues";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useAction } from "@/components/ui/use-action";

export function RetryButton({ id }: { id: string }) {
  const { pending, run } = useAction();
  return (
    <Button variant="outline" loading={pending} onClick={() => run(() => retryJob(id), { onError: (errors) => toast("error", errors.form!) })}>
      Reintentar
    </Button>
  );
}
