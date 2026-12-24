import type { SortDirection, StudyStatus } from "./study";

export type Role = "admin" | "medico";

export const ROLE_LABELS: Record<Role, string> = { admin: "Administración", medico: "Médico" };

export type Viewer = {
  role: Role;
  firstName: string;
  lastName: string;
  email: string;
  clinicName: string;
};

export type DashboardStats = {
  unassigned: number;
  uninformed: number;
  informed: number;
  rejected: number;
  total: number;
  historicTotal: number;
};

export type StudyRow = {
  id: number;
  remaining: string;
  createdAt: string;
  patientName: string;
  type: string;
  extraStudies: number;
  status: StudyStatus;
  incidences: number;
  hasHistory: boolean;
  doctorName: string | null;
  isDeleting: boolean;
};

export type StudyPage = { rows: StudyRow[]; total: number; page: number; lastPage: number; sortDirection: SortDirection };

export type DoctorOption = { id: number; name: string };

export type DoctorRow = {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
};

export type TemplateSummary = { id: number; name: string };
export type Template = TemplateSummary & { content: string };

export type Incidence = {
  id: number;
  userName: string;
  message: string;
  dayLabel: string | null;
  time: string;
  color: number;
  isMe: boolean;
  isSeen: boolean;
  seenLabel: string | null;
};

export type Attachment = { id: number; name: string };
export type ClinicHistory = { description: string; attachments: Attachment[] };

export type ReportStudy = {
  id: number;
  patientName: string;
  birthDate: string;
  sex: string;
  history: string;
  attachments: Attachment[];
  incidences: { id: number; userName: string; message: string; createdAt: string }[];
  content: string;
  hasDraft: boolean;
};

export type BatchStatus = "pending" | "processing" | "fail" | "complete";

export type BatchFile = {
  id: number;
  fileName: string;
  createdAt: string;
  patientName: string;
  patientId: string;
  status: BatchStatus;
  error: string | null;
};

export type Batch = {
  id: number;
  uuid: string;
  name: string;
  status: BatchStatus;
  files: number;
  error: string | null;
  createdAt: string;
  items: BatchFile[];
};

export type BatchPeriod = "day" | "yesterday" | "week";

export type NotificationItem = {
  id: number;
  type: "info" | "warning" | "error";
  title: string;
  content: string;
  read: boolean;
  createdAt: string;
};
