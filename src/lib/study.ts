export const STUDY_STATUSES = ["unassigned", "uninformed", "informed", "incidence", "rejected"] as const;
export type StudyStatus = (typeof STUDY_STATUSES)[number];
export type StatusFilter = "default" | StudyStatus;

export const ITEMS_PER_PAGE_OPTIONS = [15, 25, 50] as const;
export const DEFAULT_ITEMS_PER_PAGE = 50;

export type SortField = "id" | "patient_name" | "created_at";
export type SortDirection = "asc" | "desc";

export type StudyQuery = {
  status: StatusFilter;
  doctorId: number | null;
  page: number;
  itemsPerPage: number;
  sortBy: SortField;
  sortDirection: SortDirection;
};

type RawParams = Record<string, string | string[] | undefined>;

const ADMIN_FILTERS: StatusFilter[] = ["default", "unassigned", "uninformed", "informed", "rejected"];
const DOCTOR_FILTERS: StatusFilter[] = ["default", "uninformed", "informed"];

function pick<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback;
}

function positiveInt(value: unknown): number | null {
  const n = typeof value === "string" && /^\d{1,15}$/.test(value) ? Number(value) : 0;
  return n > 0 ? n : null;
}

export function parseStudyQuery(params: RawParams, isAdmin: boolean): StudyQuery {
  const items = positiveInt(params.items_per_page);
  return {
    status: pick(params.status, isAdmin ? ADMIN_FILTERS : DOCTOR_FILTERS, "default"),
    doctorId: isAdmin ? positiveInt(params.doctor_id) : null,
    page: positiveInt(params.page) ?? 1,
    itemsPerPage: items && (ITEMS_PER_PAGE_OPTIONS as readonly number[]).includes(items) ? items : DEFAULT_ITEMS_PER_PAGE,
    sortBy: pick(params.sort_by, ["id", "patient_name", "created_at"] as const, "id"),
    sortDirection: pick(params.sort_direction, ["asc", "desc"] as const, "desc"),
  };
}

export function studyQueryString(query: StudyQuery): string {
  const params = new URLSearchParams();
  if (query.status !== "default") params.set("status", query.status);
  if (query.doctorId) params.set("doctor_id", String(query.doctorId));
  if (query.page > 1) params.set("page", String(query.page));
  if (query.itemsPerPage !== DEFAULT_ITEMS_PER_PAGE) params.set("items_per_page", String(query.itemsPerPage));
  if (query.sortBy !== "id") {
    params.set("sort_by", query.sortBy);
    params.set("sort_direction", query.sortDirection);
  }
  const text = params.toString();
  return text ? `?${text}` : "";
}

/** «tc de torax» → «TC de torax» */
export function formatStudyType(type: string | null): string {
  if (!type) return "-";
  const [first = "", ...rest] = type.toLocaleLowerCase("es").split(" ");
  return [first.toLocaleUpperCase("es"), ...rest].join(" ");
}

export function remainingTime(status: StudyStatus, deadline: Date | null, now = new Date()): string {
  if (!deadline) return "-";
  const hours = Math.floor((deadline.getTime() - now.getTime()) / 3_600_000);
  if (hours < 0) return status === "uninformed" ? "Vencido" : "-";
  return `${Math.floor(hours / 24)} d ${hours % 24} h`;
}

export function incidencesLabel(count: number): string {
  return count === 1 ? "1 incidencia" : `${count} incidencias`;
}
