"use client";

import { unstable_rethrow } from "next/navigation";
import { useCallback, useState, useTransition } from "react";

import type { ActionResult, FieldErrors } from "@/lib/result";

import { toast } from "./toast";

export const UNCONFIRMED =
  "No se pudo confirmar si la acción se completó. Recargar la página para ver el estado actual. Si el problema continúa, comunicarse con soporte.";

type Handlers<T> = { onSuccess?: (data: T | undefined) => void; onError?: (errors: FieldErrors) => void };

/** Ejecuta una server action: estado de espera, errores por campo y avisos. */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<FieldErrors>({});

  const run = useCallback(<T,>(action: () => Promise<ActionResult<T>>, { onSuccess, onError }: Handlers<T> = {}) => {
    startTransition(async () => {
      let result: ActionResult<T>;
      try {
        result = await action();
      } catch (error) {
        unstable_rethrow(error);
        toast("error", UNCONFIRMED);
        return;
      }
      startTransition(() => {
        if (!result.ok) {
          setErrors(result.errors);
          onError?.(result.errors);
          return;
        }
        setErrors({});
        if (result.message) toast("success", result.message);
        onSuccess?.(result.data);
      });
    });
  }, []);

  const clear = useCallback(() => setErrors({}), []);
  return { pending, errors, run, clear };
}
