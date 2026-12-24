import { sql } from "drizzle-orm";
import { bigint, boolean, char, customType, date, foreignKey, index, int, json, mediumtext, mysqlEnum, mysqlTable, text, timestamp, unique, varchar } from "drizzle-orm/mysql-core";

import { STUDY_STATUSES } from "@/lib/study";

const id = () => bigint("id", { mode: "number", unsigned: true }).autoincrement().primaryKey();
const ref = (name: string) => bigint(name, { mode: "number", unsigned: true });
const createdAt = () => timestamp("created_at").notNull().defaultNow();
const updatedAt = () => timestamp("updated_at").notNull().defaultNow().onUpdateNow();
const string = (name: string, length = 255) => varchar(name, { length });

/** Identificadores DICOM: comparación exacta. Con la colación habitual «a1» y «Á1» serían el mismo paciente. */
const exact = customType<{ data: string; config: { length: number } }>({
  dataType: (config) => `varchar(${config?.length ?? 255}) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin`,
});

export const users = mysqlTable("users", {
  id: id(),
  firstName: string("first_name").notNull(),
  lastName: string("last_name").notNull(),
  email: string("email").notNull().unique(),
  role: mysqlEnum("role", ["admin", "medico"]).notNull(),
  emailVerifiedAt: timestamp("email_verified_at"),
  password: string("password").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const sessions = mysqlTable(
  "sessions",
  {
    id: char("id", { length: 64 }).primaryKey(),
    userId: ref("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    remember: boolean("remember").notNull().default(false),
    lastActivity: timestamp("last_activity").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user").on(t.userId), index("sessions_expires").on(t.expiresAt)],
);

export const userTokens = mysqlTable(
  "user_email_verifications",
  {
    id: id(),
    userId: ref("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    hash: char("hash", { length: 64 }).notNull().unique(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("tokens_user").on(t.userId)],
);

/** Empresa (centro médico): todo lo demás cuelga de acá. */
export const clinics = mysqlTable("clinics", {
  id: id(),
  name: string("name").notNull(),
  description: string("description").notNull(),
  userId: ref("user_id").notNull().unique().references(() => users.id),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const doctors = mysqlTable(
  "doctors",
  {
    id: id(),
    userId: ref("user_id").notNull().unique().references(() => users.id),
    clinicId: ref("clinic_id").notNull().references(() => clinics.id),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [unique("doctors_clinic_id").on(t.clinicId, t.id)],
);

export const studies = mysqlTable(
  "studies",
  {
    id: id(),
    clinicId: ref("clinic_id").notNull().references(() => clinics.id),
    doctorId: ref("doctor_id"),
    priority: int("priority").notNull().default(0),
    patientId: exact("patient_id", { length: 255 }).notNull(),
    patientName: string("patient_name").notNull(),
    modality: string("modality").notNull().default(""),
    type: string("type"),
    status: mysqlEnum("status", STUDY_STATUSES).notNull().default("unassigned"),
    birthDate: date("birth_date", { mode: "string" }),
    sex: string("sex", 16).notNull().default(""),
    maxResolutionDate: timestamp("max_resolution_date"),
    deletingAt: timestamp("deleting_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("studies_clinic_id").on(t.clinicId, t.id),
    unique("studies_clinic_patient").on(t.clinicId, t.patientId),
    index("studies_clinic_status").on(t.clinicId, t.status),
    foreignKey({ name: "studies_doctor_fk", columns: [t.clinicId, t.doctorId], foreignColumns: [doctors.clinicId, doctors.id] }),
  ],
);

export const studyHistories = mysqlTable(
  "study_clinic_history",
  {
    id: id(),
    clinicId: ref("clinic_id").notNull(),
    studyId: ref("study_id").notNull().unique(),
    description: text("description").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("history_clinic_id").on(t.clinicId, t.id),
    foreignKey({ name: "history_study_fk", columns: [t.clinicId, t.studyId], foreignColumns: [studies.clinicId, studies.id] }),
  ],
);

export const studyAttachments = mysqlTable(
  "study_clinic_history_attachment",
  {
    id: id(),
    clinicId: ref("clinic_id").notNull(),
    historyId: ref("study_clinic_history_id").notNull(),
    name: string("name").notNull(),
    filePath: string("file_path").notNull(),
    createdAt: createdAt(),
  },
  (t) => [foreignKey({ name: "attachment_history_fk", columns: [t.clinicId, t.historyId], foreignColumns: [studyHistories.clinicId, studyHistories.id] })],
);

export const reportTemplates = mysqlTable("doctor_report_templates", {
  id: id(),
  clinicId: ref("clinic_id").notNull().references(() => clinics.id),
  name: string("name").notNull(),
  content: mediumtext("content").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const studyReports = mysqlTable(
  "study_reports",
  {
    id: id(),
    clinicId: ref("clinic_id").notNull(),
    doctorId: ref("doctor_id").notNull(),
    studyId: ref("study_id").notNull().unique(),
    content: mediumtext("content").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    foreignKey({ name: "reports_study_fk", columns: [t.clinicId, t.studyId], foreignColumns: [studies.clinicId, studies.id] }),
    foreignKey({ name: "reports_doctor_fk", columns: [t.clinicId, t.doctorId], foreignColumns: [doctors.clinicId, doctors.id] }),
  ],
);

export const orthancStudies = mysqlTable(
  "studies_orthanc",
  {
    id: id(),
    clinicId: ref("clinic_id").notNull(),
    studyId: ref("study_id").notNull(),
    uid: string("uid", 64).notNull().unique(),
    externalStudyId: string("external_study_id").notNull().default(""),
    institutionName: string("institution_name"),
    referringPhysicianName: string("referring_physician_name"),
    requestedProcedureDescription: string("requested_procedure_description"),
    requestingPhysician: string("requesting_physician"),
    studyDate: string("study_date"),
    studyDescription: string("study_description").notNull().default(""),
    // Único en toda la base: dos empresas no pueden compartir un estudio del PACS.
    studyInstanceUid: exact("study_instance_uid", { length: 128 }).notNull().unique(),
    createdAt: createdAt(),
  },
  (t) => [
    index("orthanc_study").on(t.clinicId, t.studyId),
    foreignKey({ name: "orthanc_study_fk", columns: [t.clinicId, t.studyId], foreignColumns: [studies.clinicId, studies.id] }),
  ],
);

export const studyIncidences = mysqlTable(
  "study_incidences",
  {
    id: id(),
    clinicId: ref("clinic_id").notNull(),
    studyId: ref("study_id").notNull(),
    userId: ref("user_id").notNull().references(() => users.id),
    message: text("message").notNull(),
    readAt: timestamp("read_at"),
    createdAt: createdAt(),
  },
  (t) => [foreignKey({ name: "incidences_study_fk", columns: [t.clinicId, t.studyId], foreignColumns: [studies.clinicId, studies.id] })],
);

export const notifications = mysqlTable(
  "user_notification",
  {
    id: id(),
    userId: ref("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: mysqlEnum("type", ["info", "warning", "error"]).notNull(),
    title: string("title").notNull(),
    content: text("content").notNull(),
    read: boolean("readed").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("notifications_user").on(t.userId, t.id)],
);

export const batches = mysqlTable(
  "clinic_batch_studies",
  {
    id: id(),
    clinicId: ref("clinic_id").notNull().references(() => clinics.id),
    userId: ref("user_id").notNull(),
    uuid: char("uuid", { length: 36 }).notNull(),
    name: string("name").notNull(),
    status: mysqlEnum("status", ["pending", "processing", "fail", "complete"]).notNull().default("pending"),
    files: int("files").notNull().default(0),
    errorMessage: text("error_message"),
    notifiedAt: timestamp("notified_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [unique("batches_clinic_id").on(t.clinicId, t.id), unique("batches_clinic_uuid").on(t.clinicId, t.uuid), index("batches_created").on(t.clinicId, t.createdAt)],
);

export const batchFiles = mysqlTable(
  "clinic_batch_study_file",
  {
    id: id(),
    clinicId: ref("clinic_id").notNull(),
    batchId: ref("batch_studies_id").notNull(),
    fileName: string("file_name").notNull(),
    patientId: exact("patient_id", { length: 255 }).notNull(),
    patientName: string("patient_name").notNull(),
    studiesByFile: int("studies_by_file").notNull().default(0),
    status: mysqlEnum("status", ["pending", "fail", "complete"]).notNull().default("pending"),
    alreadyRegistered: boolean("already_registered").notNull().default(false),
    errorMessage: text("errors_message"),
    // Rutas de origen y respuesta del PACS: quedan acá para no llevar datos de pacientes a la cola.
    sourcePaths: json("source_paths").$type<string[]>().notNull().default(sql`(json_array())`),
    orthancUids: json("orthanc_uids").$type<string[]>().notNull().default(sql`(json_array())`),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("batch_files_patient").on(t.batchId, t.patientId),
    foreignKey({ name: "batch_files_batch_fk", columns: [t.clinicId, t.batchId], foreignColumns: [batches.clinicId, batches.id] }),
  ],
);

export const studyDeletions = mysqlTable(
  "study_deletions",
  {
    id: id(),
    studyId: ref("study_id").notNull(),
    clinicId: ref("clinic_id").notNull(),
    doctorId: ref("doctor_id"),
    status: string("status", 32),
    deletedAt: timestamp("deleted_at").notNull().defaultNow(),
  },
  (t) => [index("deletions_clinic").on(t.clinicId)],
);

/** Quién hizo qué y cuándo. Solo identificadores internos. */
export const auditLogs = mysqlTable(
  "audit_logs",
  {
    id: id(),
    clinicId: ref("clinic_id"),
    userId: ref("user_id"),
    action: string("action", 64).notNull(),
    entity: string("entity", 32),
    entityId: ref("entity_id"),
    details: json("details").$type<Record<string, string | number | boolean | null>>(),
    createdAt: createdAt(),
  },
  (t) => [index("audit_clinic").on(t.clinicId, t.createdAt)],
);
