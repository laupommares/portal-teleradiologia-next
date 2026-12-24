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

## Próxima etapa: todo el backend

Pedido: que el portal funcione igual que la referencia, sin cambiar el diseño de las vistas (aprobadas).

1. **Base de datos** — modelo, migraciones, índices y datos ficticios.
2. **Acceso** — login, recuperación de clave, roles, permisos, aislamiento por empresa y auditoría.
3. **Usuarios, clínicas y configuración** — médicos, perfil, alta de empresas.
4. **Estudios** — carga, estados, filtros, adjuntos y asignación.
5. **Informes** — plantillas, borrador, finalización y PDF. La referencia no tiene firma ni versiones.
6. **DICOM y visor** — ingesta, Orthanc, proxy de Weasis y ZIP.
7. **Procesos** — mails, notificaciones, colas y tareas programadas. La referencia no tiene facturación ni métricas propias; Horizon equivale a `/queues`.

Para cada función: leer el código original, conectarla a la vista existente, validar datos y permisos en el servidor,
probarla (también con otro rol y con otra empresa), correr lint, tipos, tests y build, actualizar `paridad.md` y hacer commit.
Si falla tras 3 intentos, se documenta y se sigue.

Límites: no modificar la referencia, nada de producción ni servicios externos reales, solo pacientes ficticios y secretos en
variables de entorno. Consultar solo para desplegar, gastar dinero, usar una cuenta externa o borrar algo fuera de esta carpeta.

Al terminar: buscar botones sin función, datos simulados y pendientes en el código; probar en el navegador el flujo completo
con cada rol, desde la carga hasta la descarga del informe finalizado; informar qué funciona, qué se probó, qué falta,
qué integraciones siguen simuladas, cómo levantarlo y los usuarios de prueba.
