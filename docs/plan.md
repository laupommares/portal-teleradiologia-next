# Plan

1. **Inventario** — `docs/paridad.md`, este plan y `CLAUDE.md`.
2. **Vistas** — todas las pantallas con datos ficticios detrás de una capa tipada.
3. **Base** — MySQL + Drizzle, sesiones, roles, permisos, auditoría y aislamiento por empresa.
4. **Funcionalidades** — cuenta, médicos, plantillas, estudios, informes, incidencias, historia clínica, notificaciones.
5. **Integraciones** — subida, Orthanc, visor, colas, tareas programadas, mails, PDF y Excel.
6. **Revisión final** — recorrer la referencia archivo por archivo y completar lo que falte.

## Stack

| Necesidad | Referencia | Acá |
|---|---|---|
| Web | Laravel 12 + Livewire 3 | Next.js 16 (App Router), React 19, TypeScript estricto, Tailwind 4 |
| Base | MySQL 8 | MySQL 8 + Drizzle ORM |
| Sesión | sesiones de Laravel | sesiones propias en MySQL, cookie httpOnly |
| Colas | Redis + Horizon | Redis + BullMQ, página de estado para operadores |
| Archivos | MinIO (S3) | MinIO (S3) |
| PACS | Orthanc | Orthanc en red interna |
| Mail | SendGrid | SMTP (Mailpit en desarrollo) o SendGrid |
| PDF / Excel | dompdf / PhpSpreadsheet | pdfmake / ExcelJS |
| Tests | PHPUnit | Vitest (unidad e integración) y Playwright |
