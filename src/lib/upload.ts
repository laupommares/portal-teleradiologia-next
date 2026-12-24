export const FORBIDDEN_EXTENSIONS = [
  "exe", "sh", "bat", "cmd", "php", "js", "jar", "com", "msi", "pdf", "html", "htm", "command",
  "txt", "inf", "xml", "ds_store", "png", "jpg", "jpeg", "css",
];

export function fileExtension(name: string): string {
  const parts = name.toLowerCase().split(".");
  return parts.length > 1 ? parts.pop()! : "";
}

export const isForbiddenFile = (name: string) => FORBIDDEN_EXTENSIONS.includes(fileExtension(name));

export const ATTACHMENT_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  zip: "application/zip",
};
export const ATTACHMENT_MAX_BYTES = 100 * 1024 * 1024;
export const ATTACHMENT_TYPE_ERROR = "Los archivos deben ser PDF, JPG, PNG o ZIP.";
export const ATTACHMENT_SIZE_ERROR = "Cada archivo puede pesar hasta 100 MB.";

export function attachmentError(name: string, size: number): string | null {
  if (!ATTACHMENT_TYPES[fileExtension(name)]) return ATTACHMENT_TYPE_ERROR;
  if (size > ATTACHMENT_MAX_BYTES) return ATTACHMENT_SIZE_ERROR;
  return null;
}
