import type { ActionResult } from "@/lib/result";
import { fail } from "@/lib/result";
import type { StudyQuery, StudyStatus } from "@/lib/study";
import type { Batch, BatchPeriod, ClinicHistory, DashboardStats, DoctorOption, DoctorRow, Incidence, NotificationItem, ReportStudy, StudyPage, StudyRow, Template, Viewer } from "@/lib/types";

import type { Actor } from "./session";

// Datos ficticios de la etapa 2. Ningún nombre corresponde a una persona real.
const done = async (message?: string): Promise<ActionResult> => ({ ok: true, message });
const STATUSES: StudyStatus[] = ["unassigned", "uninformed", "informed", "rejected"];
const DOCTORS: DoctorRow[] = [
  { id: 1, email: "medica.uno@example.test", firstName: "Médica", lastName: "Ficticia Uno", isActive: true },
  { id: 2, email: "medico.dos@example.test", firstName: "Médico", lastName: "Ficticio Dos", isActive: false },
];
const STUDIES: StudyRow[] = Array.from({ length: 64 }, (_, index) => {
  const status = STATUSES[index % 4]!;
  return {
    id: 64 - index, remaining: status === "uninformed" ? "1 d 4 h" : "-", createdAt: "24/12/26", patientName: `Paciente Ficticio ${64 - index}`, type: "TC de torax",
    extraStudies: index % 5 === 0 ? 2 : 0, status, incidences: index % 6 === 0 ? 3 : 0, hasHistory: index % 3 === 0,
    doctorName: status === "unassigned" ? null : "Médica Ficticia Uno", isDeleting: index === 7,
  };
});

export const account = {
  authenticate: async ({ email }: { email: string; password: string; ip: string }): Promise<ActionResult<{ userId: number }>> =>
    email ? { ok: true, data: { userId: email.startsWith("medic") ? 2 : 1 } } : fail("El correo electrónico o la contraseña son incorrectos."),
  forgotPassword: (email: string, ip: string) => done(email && ip ? "Se envió el enlace. Revisar también la carpeta de correo no deseado." : undefined),
  isResetTokenValid: async (hash: string) => hash.length > 0,
  resetPassword: (input: { hash: string; password: string; confirmation: string }) => done(input.hash && "Contraseña restablecida. Ya se puede iniciar sesión."),
  getViewer: async (actor: Actor): Promise<Viewer> => ({ role: actor.role, firstName: "Persona", lastName: "Ficticia", email: "persona@example.test", clinicName: "Centro Ficticio" }),
  updateProfile: (actor: Actor, input: object) => done(actor && input && "Perfil actualizado."),
  updatePassword: (actor: Actor, input: object, session: string) => done(actor && input && session && "Contraseña actualizada."),
};
export const dashboard = {
  getStats: async (actor: Actor): Promise<DashboardStats> => ({ unassigned: 16, uninformed: 16, informed: 16, rejected: 16, total: 64, historicTotal: 70 + actor.userId }),
};
export const doctors = {
  listDoctors: async (actor: Actor) => (actor ? DOCTORS : []),
  listDoctorOptions: async (actor: Actor): Promise<DoctorOption[]> => (actor ? [{ id: 1, name: "Médica Ficticia Uno" }] : []),
  addDoctor: (actor: Actor, input: object) => done(actor && input && "Médico agregado."),
  updateDoctor: (actor: Actor, id: number, input: object) => done(actor && id && input ? "Médico actualizado." : undefined),
  setDoctorActive: (actor: Actor, id: number, active: boolean) => done(actor && id && active ? "Médico activado." : "Médico desactivado."),
  deleteDoctor: (actor: Actor, id: number) => done(actor && id ? "Médico eliminado." : undefined),
};
const TEMPLATES: Template[] = [{ id: 1, name: "Tomografía de tórax", content: "<div><strong>Técnica</strong></div><div>Texto de ejemplo.</div>" }];
export const templates = {
  listTemplates: async (actor: Actor) => (actor ? TEMPLATES : []),
  getTemplate: async (actor: Actor, id: number) => (actor && TEMPLATES.find((item) => item.id === id)) || null,
  createTemplate: (actor: Actor, input: object) => done(actor && input && "Plantilla creada."),
  updateTemplate: (actor: Actor, id: number, input: object) => done(actor && id && input ? "Plantilla actualizada." : undefined),
  deleteTemplate: (actor: Actor, id: number) => done(actor && id ? "Plantilla eliminada." : undefined),
};
export const studies = {
  async listStudies(actor: Actor, query: StudyQuery): Promise<StudyPage> {
    const visible = STUDIES.filter((study) => (actor.role === "admin" || ["uninformed", "informed"].includes(study.status)) && (query.status === "default" || study.status === query.status));
    const lastPage = Math.max(1, Math.ceil(visible.length / query.itemsPerPage));
    const page = Math.min(query.page, lastPage);
    return { rows: visible.slice((page - 1) * query.itemsPerPage, page * query.itemsPerPage), total: visible.length, page, lastPage, sortDirection: query.sortDirection };
  },
  assignStudy: (actor: Actor, id: number, doctorId: number) => done(actor && id && doctorId ? "Estudio asignado." : undefined),
  bulkAssignStudies: async (actor: Actor, ids: number[], doctorId: number | null): Promise<ActionResult<{ assigned: number; failed: number[] }>> =>
    actor && doctorId ? { ok: true, data: { assigned: ids.length, failed: [] } } : fail({ doctorId: "El médico es obligatorio." }),
  sendBackForReview: (actor: Actor, id: number) => done(actor && id ? "Revisión solicitada." : undefined),
  deleteStudies: async (actor: Actor, ids: number[]): Promise<ActionResult<number[]>> => ({ ok: true, data: actor ? ids : [] }),
  getDeletionState: async (actor: Actor, ids: number[]) => ({ deleting: !actor && ids.length > 0, remaining: 0 }),
  rejectStudy: async (actor: Actor, id: number, reason: string) => (actor && id && reason.trim().length >= 3 ? done("Estudio rechazado.") : fail("Indicar el motivo del rechazo.")),
};
const CHAT: Incidence[] = [
  { id: 1, userName: "Médica Ficticia Uno", message: "Falta la serie con contraste.", dayLabel: "Ayer", time: "10:20", color: 2, isMe: false, isSeen: true, seenLabel: null },
  { id: 2, userName: "Persona Ficticia", message: "Se vuelve a subir.", dayLabel: "Hoy", time: "09:05", color: 1, isMe: true, isSeen: true, seenLabel: "Visto hoy a las 09:30" },
];
export const incidences = {
  openIncidences: async (actor: Actor, id: number): Promise<ActionResult<Incidence[]>> => ({ ok: true, data: actor && id ? CHAT : [] }),
  postIncidence: async (actor: Actor, id: number, message: string): Promise<ActionResult<Incidence[]>> => ({
    ok: true, data: actor && id ? [...CHAT, { ...CHAT[1]!, id: Date.now(), message, dayLabel: null, isSeen: false, seenLabel: "Enviado" }] : [],
  }),
};
export const history = {
  openHistory: async (actor: Actor, id: number): Promise<ActionResult<ClinicHistory>> => ({ ok: true, data: { description: actor && id ? "Control anual." : "", attachments: [{ id: 1, name: "orden.pdf" }] } }),
  saveHistory: async (actor: Actor, id: number, description: string, files: boolean) => (actor && id && (description || files) ? done("Historia clínica guardada.") : fail("Agregar una descripción o al menos un archivo.")),
};
export const reports = {
  getReportStudy: async (actor: Actor, id: number): Promise<ReportStudy | null> =>
    actor ? { id, patientName: "Paciente Ficticio", birthDate: "01/02/1980", sex: "Femenino", history: "Control anual.", attachments: [{ id: 1, name: "orden.pdf" }], incidences: CHAT.map((item) => ({ ...item, createdAt: "23/12/2026 10:20" })), content: "", hasDraft: false } : null,
  saveDraft: (actor: Actor, id: number, content: string) => done(actor && id && content ? "Borrador guardado." : undefined),
  finalizeReport: (actor: Actor, id: number, content: string) => done(actor && id && content ? "Informe finalizado." : undefined),
};
export const notifications = {
  listNotifications: async (actor: Actor): Promise<NotificationItem[]> => (actor ? [
    { id: 2, type: "warning", title: "Estudio rechazado", content: "Paciente: Paciente Ficticio 3. El motivo está en las incidencias del estudio.", read: false, createdAt: "24/12/2026 09:00" },
    { id: 1, type: "info", title: "Estudios subidos", content: "Se agregaron 3 estudios.", read: true, createdAt: "23/12/2026 18:00" },
  ] : []),
  markRead: async (actor: Actor, ids: number[]) => void [actor, ids],
  deleteNotification: async (actor: Actor, id: number) => void [actor, id],
  deleteAll: async (actor: Actor) => void actor,
};
export const batches = {
  listBatches: async (actor: Actor, period: BatchPeriod): Promise<Batch[]> => (actor && period === "day" ? [{
    id: 1, uuid: "00000000-0000-4000-8000-000000000001", name: "Carpeta ficticia", status: "complete", files: 1, error: null, createdAt: "24/12/26 08:00",
    items: [{ id: 1, fileName: "Paciente 1", createdAt: "24/12/26 08:00", patientName: "Paciente Ficticio", patientId: "FIC-1", status: "complete", error: null }],
  }] : []),
};
export const viewer = {
  createViewerLink: async (actor: Actor, id: number): Promise<ActionResult<string>> => (actor && id ? fail("Sin servidor de imágenes.") : fail("")),
};
