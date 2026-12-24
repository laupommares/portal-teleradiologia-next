"use client";

import { useEffect, useRef, useState, type SubmitEvent } from "react";

import { postIncidence } from "@/app/actions/studies";
import { AlertMessage } from "@/components/ui/alert-message";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { useAction } from "@/components/ui/use-action";
import type { Incidence } from "@/lib/types";

import { PatientChip } from "./patient-chip";

const AVATARS = ["bg-blue-200", "bg-green-200", "bg-purple-200", "bg-pink-200", "bg-yellow-200", "bg-red-200"];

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
    <Modal size="lg" icon="report_problem" title="Incidencias del estudio" subtitle="Mensajes entre el centro médico y el médico" onClose={onClose}>
      {patientName && <PatientChip name={patientName} />}
      <div ref={list} className="max-h-[350px] space-y-4 overflow-y-auto pr-1">
        {items.map((item) => (
          <div key={item.id} data-incidence>
            {item.dayLabel && (
              <div className="mb-4 flex justify-center">
                <span className="rounded-full bg-background px-3 py-0.5 text-xs font-medium text-secondary">{item.dayLabel}</span>
              </div>
            )}
            <div className={`flex ${item.isMe ? "justify-end" : "justify-start"}`}>
              <div className={`flex max-w-[75%] items-start gap-2 ${item.isMe ? "flex-row-reverse text-right" : ""}`}>
                {!item.isMe && (
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-bold text-primary ${AVATARS[item.color % AVATARS.length]}`}>
                    {item.userName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="mb-1 text-xs font-semibold text-gray-500">{item.userName}</div>
                  <div className={`rounded-xl px-3 pb-1.5 pt-2 text-left text-sm shadow ${item.isMe ? "bg-accent text-white" : "bg-gray-100 text-primary"}`}>
                    <span className="whitespace-pre-line break-words">{item.message}</span>
                    <div className={`mt-0.5 text-right text-[11px] ${item.isMe ? "text-white/80" : "text-secondary"}`}>{item.time}</div>
                  </div>
                  {item.seenLabel && (
                    <div className={`mt-1 flex items-center justify-end gap-1 text-xs ${item.isSeen ? "text-accent" : "text-secondary"}`}>
                      <Icon name={item.isSeen ? "done_all" : "done"} className="text-[14px]!" />
                      {item.seenLabel}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
        {items.length === 0 && <div className="mt-4 text-center text-sm text-gray-500">No hay incidencias.</div>}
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
          className="w-full resize-none rounded-lg border border-gray px-3 py-2"
          placeholder="Describir la incidencia"
        />
        <AlertMessage message={errors.form} className="mt-1" />
        <div className="mt-3 flex justify-end gap-3">
          <Button color="gray" onClick={onClose}>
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
