import { and, asc, eq } from "drizzle-orm";

import { fail, type ActionResult } from "@/lib/result";
import type { Template } from "@/lib/types";
import { templateSchema, validate } from "@/lib/validation";

import { audit } from "../audit";
import { db, reportTemplates } from "../db";
import { sanitizeReport } from "../html";
import type { Actor } from "../session";

const NOT_FOUND = "No se encontró la plantilla.";
const columns = { id: reportTemplates.id, name: reportTemplates.name, content: reportTemplates.content };
const own = (actor: Actor, id: number) => and(eq(reportTemplates.id, id), eq(reportTemplates.clinicId, actor.clinicId));

export async function listTemplates(actor: Actor): Promise<Template[]> {
  return db().select(columns).from(reportTemplates).where(eq(reportTemplates.clinicId, actor.clinicId)).orderBy(asc(reportTemplates.id));
}

export async function getTemplate(actor: Actor, id: number): Promise<Template | null> {
  const [template] = await db().select(columns).from(reportTemplates).where(own(actor, id));
  return template ?? null;
}

function parse(input: { name: string; content: string }) {
  const parsed = validate(templateSchema, input);
  return parsed.ok ? { ok: true as const, data: { name: parsed.data.name, content: sanitizeReport(parsed.data.content) } } : parsed;
}

export async function createTemplate(actor: Actor, input: { name: string; content: string }): Promise<ActionResult> {
  const parsed = parse(input);
  if (!parsed.ok) return parsed;
  await db().transaction(async (tx) => {
    const [row] = await tx.insert(reportTemplates).values({ clinicId: actor.clinicId, ...parsed.data }).$returningId();
    await audit(tx, actor, { action: "template.create", entity: "template", entityId: row!.id });
  });
  return { ok: true, message: "Plantilla creada." };
}

export async function updateTemplate(actor: Actor, id: number, input: { name: string; content: string }): Promise<ActionResult> {
  const parsed = parse(input);
  if (!parsed.ok) return parsed;
  return db().transaction(async (tx) => {
    const [result] = await tx.update(reportTemplates).set(parsed.data).where(own(actor, id));
    if (!result.affectedRows) return fail(NOT_FOUND);
    await audit(tx, actor, { action: "template.update", entity: "template", entityId: id });
    return { ok: true, message: "Plantilla actualizada." };
  });
}

export async function deleteTemplate(actor: Actor, id: number): Promise<ActionResult> {
  return db().transaction(async (tx) => {
    const [result] = await tx.delete(reportTemplates).where(own(actor, id));
    if (!result.affectedRows) return fail(NOT_FOUND);
    await audit(tx, actor, { action: "template.delete", entity: "template", entityId: id });
    return { ok: true, message: "Plantilla eliminada." };
  });
}
