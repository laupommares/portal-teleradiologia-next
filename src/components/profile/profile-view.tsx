"use client";

import { Pencil, X } from "lucide-react";
import { useState, type SubmitEvent } from "react";

import { updatePassword, updateProfile } from "@/app/actions/profile";
import { AlertMessage } from "@/components/ui/alert-message";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { INPUT, LABEL, PasswordField } from "@/components/ui/field";
import { useAction } from "@/components/ui/use-action";
import { PASSWORD_REQUIREMENTS } from "@/lib/password";
import { ROLE_LABELS, type Viewer } from "@/lib/types";

const TABS = [
  { id: "profile", label: "Datos de la cuenta" },
  { id: "password", label: "Cambiar contraseña" },
] as const;

export function ProfileView({ viewer }: { viewer: Viewer }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("profile");
  return (
    <>
      <div className="-mx-4 flex gap-1 overflow-x-auto border-b px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`-mb-px shrink-0 cursor-pointer border-b-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors select-none focus-visible:ring-inset ${tab === item.id ? "border-primary" : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <Card className="w-full max-w-3xl p-4 sm:p-6">{tab === "profile" ? <ProfileForm viewer={viewer} /> : <PasswordForm />}</Card>
    </>
  );
}

function ProfileForm({ viewer }: { viewer: Viewer }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(viewer);
  const { pending, errors, run, clear } = useAction();

  const fields: { name: "firstName" | "lastName" | "clinicName" | "email"; label: string; type?: string }[] = [
    { name: "firstName", label: "Nombre" },
    { name: "lastName", label: "Apellido" },
    ...(viewer.role === "admin" ? [{ name: "clinicName" as const, label: "Nombre del centro médico" }] : []),
    { name: "email", label: "Correo electrónico", type: "email" },
  ];

  function toggle() {
    setForm(viewer);
    clear();
    setEditing(!editing);
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const { firstName, lastName, email, clinicName } = form;
    run(() => updateProfile({ firstName, lastName, email, clinicName }), { onSuccess: () => setEditing(false) });
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex min-h-9 items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Datos de la cuenta</h2>
        <Button variant="ghost" size="sm" icon={editing ? X : Pencil} onClick={toggle}>
          {editing ? "Cancelar" : "Editar"}
        </Button>
      </div>
      {fields.map(({ name, label, type = "text" }) =>
        editing ? (
          <div key={name} className="flex flex-col gap-2">
            <label htmlFor={`profile-${name}`} className={LABEL}>
              {label}
            </label>
            <input id={`profile-${name}`} type={type} value={form[name]} onChange={(event) => setForm({ ...form, [name]: event.target.value })} className={INPUT} />
            <AlertMessage message={errors[name]} />
          </div>
        ) : (
          <div key={name}>
            <p className="text-muted-foreground">{label}</p>
            <p className="font-medium break-words">{viewer[name]}</p>
          </div>
        ),
      )}
      <div>
        <p className="text-muted-foreground">Rol asignado</p>
        <p className="font-medium">{ROLE_LABELS[viewer.role]}</p>
      </div>
      <AlertMessage message={errors.form} />
      {editing && (
        <Button type="submit" loading={pending} className="sm:self-end">
          Guardar cambios
        </Button>
      )}
    </form>
  );
}

function PasswordForm() {
  const empty = { current: "", password: "", confirmation: "" };
  const [form, setForm] = useState(empty);
  const { pending, errors, run } = useAction();
  const bind = (name: keyof typeof form) => ({
    name,
    value: form[name],
    error: errors[name],
    onChange: (event: { target: { value: string } }) => setForm({ ...form, [name]: event.target.value }),
  });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    run(() => updatePassword(form), { onSuccess: () => setForm(empty) });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">Cambiar contraseña</h2>
        <p className="text-muted-foreground">{PASSWORD_REQUIREMENTS}</p>
      </div>
      <PasswordField label="Contraseña actual" autoComplete="current-password" {...bind("current")} />
      <PasswordField label="Nueva contraseña" autoComplete="new-password" {...bind("password")} />
      <PasswordField label="Confirmar nueva contraseña" autoComplete="new-password" {...bind("confirmation")} />
      <AlertMessage message={errors.form} />
      <Button type="submit" loading={pending} className="sm:self-end">
        Guardar contraseña
      </Button>
    </form>
  );
}
