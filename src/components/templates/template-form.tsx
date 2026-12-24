"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";

import { saveTemplate } from "@/app/actions/templates";
import { AlertMessage } from "@/components/ui/alert-message";
import { Button } from "@/components/ui/button";
import { RichEditor } from "@/components/ui/rich-editor";
import { useAction } from "@/components/ui/use-action";
import type { Template } from "@/lib/types";

export function TemplateForm({ title, template }: { title: string; template?: Template }) {
  const router = useRouter();
  const { pending, errors, run } = useAction();
  const [name, setName] = useState(template?.name ?? "");
  const [content, setContent] = useState(template?.content ?? "");

  function submit(event: SubmitEvent) {
    event.preventDefault();
    run(() => saveTemplate({ id: template?.id ?? null, name, content }), { onSuccess: () => router.push("/admin/templates") });
  }

  return (
    <div className="flex flex-col px-4 pt-8 text-primary md:pt-16">
      <div className="mx-8 border-l-4 border-accent pl-4">
        <div className="mb-1 flex items-center space-x-2 text-sm">
          <Link href="/admin/templates" className="text-secondary hover:underline">
            Plantillas
          </Link>
          <span>/</span>
          <span className="font-medium">{title}</span>
        </div>
        <h2 className="text-2xl font-semibold leading-tight tracking-tight">{title}</h2>
      </div>
      <div className="mx-8 mt-4 border-b border-gray shadow-sm" />
      <form onSubmit={submit} className="mx-4 w-full max-w-[90%] pb-8 md:mx-8">
        <div className="my-4 flex flex-col gap-2">
          <label htmlFor="template-name">Nombre</label>
          <input
            id="template-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ej.: Tomografía de tórax"
            className="w-full rounded border border-gray bg-white p-2 shadow"
          />
          <AlertMessage message={errors.name} />
        </div>
        <RichEditor initialValue={template?.content ?? ""} onChange={setContent} className="h-[calc(100vh-430px)] min-h-48" />
        <AlertMessage message={errors.content} className="mt-2" />
        <AlertMessage message={errors.form} className="mt-2" />
        <div className="mt-4 flex w-full justify-end">
          <Button type="submit" loading={pending}>
            Guardar plantilla
          </Button>
        </div>
      </form>
    </div>
  );
}
