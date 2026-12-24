"use client";

import { useState, type SubmitEvent } from "react";

import { updatePassword, updateProfile } from "@/app/actions/profile";
import { AlertMessage } from "@/components/ui/alert-message";
import { Button } from "@/components/ui/button";
import { PasswordField } from "@/components/ui/field";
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
    <div className="mx-4 my-8 max-w-3xl font-poppins lg:mx-8">
      <div className="overflow-hidden rounded-2xl border border-gray bg-white shadow-md">
        <div className="flex border-b border-gray bg-white">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex-1 cursor-pointer select-none rounded-t-2xl py-3 text-center text-sm transition ${tab === item.id ? "border-b-4 border-accent bg-accent/10 font-semibold text-accent" : "text-secondary hover:text-primary"}`}
            >
              {item.label}
            </button>
          ))}
        </div>
        {tab === "profile" ? <ProfileForm viewer={viewer} /> : <PasswordForm />}
      </div>
    </div>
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
    <div className="p-8">
      <div className="mb-2 flex items-center justify-end">
        <button type="button" onClick={toggle} className="cursor-pointer text-sm font-medium text-accent transition hover:underline">
          {editing ? "Cancelar" : "Editar"}
        </button>
      </div>
      <form noValidate onSubmit={submit} className="space-y-5 text-sm text-secondary">
        {fields.map(({ name, label, type = "text" }) => (
          <div key={name}>
            <label htmlFor={`profile-${name}`} className="mb-1 block text-xs">
              {label}
            </label>
            {editing ? (
              <input
                id={`profile-${name}`}
                type={type}
                value={form[name]}
                onChange={(event) => setForm({ ...form, [name]: event.target.value })}
                className="w-full rounded-lg border border-gray px-4 py-2 text-primary"
              />
            ) : (
              <p className="w-full rounded-lg bg-accent-soft/60 px-4 py-2 font-medium text-primary">{viewer[name]}</p>
            )}
            <AlertMessage message={errors[name]} className="mt-1" />
          </div>
        ))}
        <div>
          <p className="mb-1 text-xs">Rol asignado</p>
          <p className="font-medium text-primary">{ROLE_LABELS[viewer.role]}</p>
        </div>
        <AlertMessage message={errors.form} />
        {editing && (
          <div className="flex justify-end pt-3">
            <Button type="submit" loading={pending}>
              Guardar cambios
            </Button>
          </div>
        )}
      </form>
    </div>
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
    labelClassName: "mb-1 block text-sm font-medium text-secondary",
    className: "w-full rounded-lg border border-gray px-4 py-2 pr-12 text-sm text-primary",
  });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    run(() => updatePassword(form), { onSuccess: () => setForm(empty) });
  }

  return (
    <form onSubmit={submit} className="space-y-5 p-8">
      <div>
        <h2 className="mb-1 text-lg font-semibold text-primary">Cambiar contraseña</h2>
        <AlertMessage type="info" message={PASSWORD_REQUIREMENTS} className="rounded-md bg-background p-3" />
      </div>
      <PasswordField label="Contraseña actual" autoComplete="current-password" {...bind("current")} />
      <PasswordField label="Nueva contraseña" autoComplete="new-password" {...bind("password")} />
      <PasswordField label="Confirmar nueva contraseña" autoComplete="new-password" {...bind("confirmation")} />
      <AlertMessage message={errors.form} />
      <div className="flex justify-end pt-2">
        <Button type="submit" loading={pending}>
          Guardar contraseña
        </Button>
      </div>
    </form>
  );
}
