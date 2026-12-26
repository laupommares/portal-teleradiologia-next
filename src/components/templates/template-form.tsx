"use client";

import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";

import { saveTemplate } from "@/app/actions/templates";
import { BackLink } from "@/components/layout/back-link";
import { PageHeader } from "@/components/layout/section-header";
import { AlertMessage } from "@/components/ui/alert-message";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { INPUT, LABEL } from "@/components/ui/field";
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
    <>
      <div className="flex flex-col gap-2">
        <BackLink href="/admin/templates">Plantillas</BackLink>
        <PageHeader title={title} />
      </div>
      <Card className="p-4 sm:p-6">
        <form onSubmit={submit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="template-name" className={LABEL}>
              Nombre
            </label>
            <input id="template-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ej.: Tomografía de tórax" className={INPUT} />
            <AlertMessage message={errors.name} />
          </div>
          <div className="flex flex-col gap-2">
            <RichEditor initialValue={template?.content ?? ""} onChange={setContent} className="h-[calc(100vh-430px)] min-h-64!" />
            <AlertMessage message={errors.content} />
          </div>
          <AlertMessage message={errors.form} />
          <Button type="submit" loading={pending} className="sm:self-end">
            Guardar plantilla
          </Button>
        </form>
      </Card>
    </>
  );
}
