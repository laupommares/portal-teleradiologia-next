"use client";

import { Check, CheckCheck } from "lucide-react";
import { useEffect, useRef, useState, type SubmitEvent } from "react";

import { postIncidence } from "@/app/actions/studies";
import { AlertMessage } from "@/components/ui/alert-message";
import { Button } from "@/components/ui/button";
import { TEXTAREA } from "@/components/ui/field";
import { Modal, MODAL_FOOTER } from "@/components/ui/modal";
import type { Tone } from "@/components/ui/tone-icon";
import { useAction } from "@/components/ui/use-action";
import type { Incidence } from "@/lib/types";

import { PatientChip } from "./patient-chip";

const AVATARS: Tone[] = ["azul", "verde", "amarillo", "rosa", "naranja"];

type Props = { studyId: number; patientName: string | null; initial: Incidence[]; onClose: () => void };

export function IncidencesModal({ studyId, patientName, initial, onClose }: Props) {
  const [items, setItems] = useState(initial);
  const [message, setMessage] = useState("");
  const { pending, errors, run } = useAction();
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [items]);

  function send() {
    if (pending || !message.trim()) return;
    run(() => postIncidence(studyId, message), {
      onSuccess: (updated) => {
        setMessage("");
        if (updated) setItems(updated);
      },
    });
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    send();
  }

  return (
    <Modal size="lg" title="Incidencias del estudio" subtitle="Mensajes entre el centro médico y el médico" onClose={onClose}>
      {patientName && <PatientChip name={patientName} />}
      <div ref={list} className="scrollbar-soft max-h-[350px] space-y-4 overflow-y-auto pr-1">
        {items.map((item) => (
          <div key={item.id} data-incidence>
            {item.dayLabel && (
              <div className="mb-4 flex justify-center">
                <span className="rounded-full bg-muted px-3 py-0.5 text-xs font-medium text-muted-foreground">{item.dayLabel}</span>
              </div>
            )}
            <div className={`flex ${item.isMe ? "justify-end" : "justify-start"}`}>
              <div className={`flex max-w-[75%] items-start gap-2 ${item.isMe ? "flex-row-reverse text-right" : ""}`}>
                {!item.isMe && (
                  <div data-tone={AVATARS[item.color % AVATARS.length]} className="flex size-8 shrink-0 items-center justify-center rounded-full bg-tone text-sm font-semibold text-tone-ink">
                    {item.userName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="mb-1 text-xs font-medium text-muted-foreground">{item.userName}</div>
                  <div className={`rounded-xl px-3 pb-1.5 pt-2 text-left text-sm ${item.isMe ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                    <span className="whitespace-pre-line break-words">{item.message}</span>
                    <div className={`mt-0.5 text-right text-xs ${item.isMe ? "text-primary-foreground/75" : "text-muted-foreground"}`}>{item.time}</div>
                  </div>
                  {item.seenLabel && (
                    <div className={`mt-1 flex items-center justify-end gap-1 text-xs ${item.isSeen ? "text-accent-foreground" : "text-muted-foreground"}`}>
                      {item.isSeen ? <CheckCheck className="size-3.5" /> : <Check className="size-3.5" />}
                      {item.seenLabel}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
        {items.length === 0 && <p className="py-6 text-center text-muted-foreground">No hay incidencias.</p>}
      </div>
      <form onSubmit={submit} className="mt-6">
        <textarea
          name="incidence"
          rows={3}
          value={message}
          readOnly={pending}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            send();
          }}
          className={TEXTAREA}
          placeholder="Describir la incidencia"
        />
        <AlertMessage message={errors.form} className="mt-1" />
        <div className={`mt-4 ${MODAL_FOOTER}`}>
          <Button variant="outline" onClick={onClose}>
            Cerrar
          </Button>
          <Button type="submit" loading={pending}>
            Enviar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
