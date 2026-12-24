import { describe, expect, it } from "vitest";

import { visibleTextError } from "@/lib/html";
import { pageItems } from "@/lib/pagination";
import { isStrongPassword } from "@/lib/password";
import { formatPatientName, initials } from "@/lib/patient-name";
import { formatStudyType, parseStudyQuery, remainingTime, studyQueryString } from "@/lib/study";
import { bulkAssignMessage, deletionQueuedMessage, deletionResult } from "@/lib/study-messages";
import { attachmentError, isForbiddenFile } from "@/lib/upload";
import { personSchema, templateSchema, validate } from "@/lib/validation";

describe("nombre del paciente", () => {
  it.each([
    ["FICTICIA^ALMA MARIA", "Ficticia Alma Maria"],
    ["ÑANDÚ^ÁNGEL", "Ñandú Ángel"],
    ["o'demo^ana", "O'demo Ana"],
    [null, "-"],
  ])("%s → %s", (input, output) => expect(formatPatientName(input)).toBe(output));

  it("toma dos iniciales", () => {
    expect(initials("centro", "norte", "demo")).toBe("CN");
    expect(initials("", "")).toBe("");
  });
});

describe("listado", () => {
  it("formatea el tipo con la primera palabra en mayúsculas", () => {
    expect(formatStudyType("TC DE TÓRAX")).toBe("TC de tórax");
    expect(formatStudyType(null)).toBe("-");
  });

  it("calcula el tiempo restante", () => {
    const now = new Date("2026-01-01T00:00:00Z");
    const at = (hours: number) => new Date(now.getTime() + hours * 3_600_000);
    expect(remainingTime("uninformed", at(47.9), now)).toBe("1 d 23 h");
    expect(remainingTime("uninformed", at(-1), now)).toBe("Vencido");
    expect(remainingTime("informed", at(-1), now)).toBe("-");
    expect(remainingTime("unassigned", null, now)).toBe("-");
  });

  it("descarta parámetros no válidos o de otro rol", () => {
    const params = { status: "rejected", doctor_id: "4", page: "-1", items_per_page: "9999", sort_by: "password", sort_direction: "x" };
    expect(parseStudyQuery(params, true)).toEqual({ status: "rejected", doctorId: 4, page: 1, itemsPerPage: 50, sortBy: "id", sortDirection: "desc" });
    expect(parseStudyQuery(params, false)).toMatchObject({ status: "default", doctorId: null });
  });

  it("escribe y vuelve a leer la misma consulta", () => {
    const query = { status: "informed", doctorId: 3, page: 2, itemsPerPage: 15, sortBy: "patient_name", sortDirection: "asc" } as const;
    expect(parseStudyQuery(Object.fromEntries(new URLSearchParams(studyQueryString(query))), true)).toEqual(query);
  });

  it("pagina con las ventanas de la referencia", () => {
    expect(pageItems(1, 3)).toEqual([1, 2, 3]);
    expect(pageItems(10, 20)).toEqual([1, 2, "…", 9, 10, 11, "…", 19, 20]);
    expect(pageItems(20, 20)).toEqual([1, 2, "…", 15, 16, 17, 18, 19, 20]);
  });
});

describe("mensajes", () => {
  it("asignación múltiple", () => {
    expect(bulkAssignMessage(1, 0)).toEqual({ type: "success", message: "Estudio asignado." });
    expect(bulkAssignMessage(3, 0).message).toBe("3 estudios asignados.");
    expect(bulkAssignMessage(2, 1)).toMatchObject({ type: "error", message: expect.stringContaining("Se asignaron 2 estudios. No se pudo asignar 1") });
  });

  it("eliminación", () => {
    expect(deletionQueuedMessage(2)).toBe("Eliminando 2 estudios. Se mostrará un aviso al finalizar.");
    expect(deletionResult(1, 0)).toEqual({ type: "success", message: "Estudio eliminado." });
    expect(deletionResult(3, 1).message).toMatch(/^Se eliminaron 2 estudios; 1 no se pudo eliminar\./);
    expect(deletionResult(1, 1).message).toMatch(/^No se pudo eliminar el estudio\./);
  });
});

describe("validaciones", () => {
  it("cuenta el texto visible, no las etiquetas", () => {
    const check = (html: string) => visibleTextError(html, 10, "vacío", "corto");
    expect(check("<div>&nbsp;<br></div>")).toBe("vacío");
    expect(check("<strong>123456789</strong>")).toBe("corto");
    expect(check("<div>1234567890</div>")).toBeNull();
  });

  it("exige ocho caracteres, mayúscula y número", () => {
    expect(isStrongPassword("Clave1234")).toBe(true);
    for (const value of ["Clave12", "clave1234", "ClaveClave"]) expect(isStrongPassword(value)).toBe(false);
  });

  it("devuelve el primer error de cada campo", () => {
    expect(validate(personSchema, { email: "", firstName: "Al", lastName: "" })).toEqual({
      ok: false,
      errors: { email: "El correo electrónico es obligatorio.", firstName: "El nombre debe tener al menos 3 caracteres.", lastName: "El apellido es obligatorio." },
    });
    expect(validate(personSchema, { email: "x", firstName: "Ana", lastName: "Demo" })).toEqual({ ok: false, errors: { email: "El correo electrónico no es válido." } });
    expect(validate(personSchema, { email: " A@Example.TEST ", firstName: " Ana ", lastName: "Demo" })).toEqual({ ok: true, data: { email: "a@example.test", firstName: "Ana", lastName: "Demo" } });
    expect(validate(templateSchema, { name: "", content: "" })).toMatchObject({ errors: { name: "El nombre de la plantilla es obligatorio.", content: "El contenido es obligatorio." } });
  });

  it("limita los archivos", () => {
    expect(isForbiddenFile("a/b/INFORME.PDF")).toBe(true);
    expect(isForbiddenFile("IM0001")).toBe(false);
    expect(attachmentError("orden.exe", 1)).toBe("Los archivos deben ser PDF, JPG, PNG o ZIP.");
    expect(attachmentError("orden.pdf", 101 * 1024 * 1024)).toBe("Cada archivo puede pesar hasta 100 MB.");
    expect(attachmentError("orden.PDF", 10)).toBeNull();
  });
});
