# Paridad con la referencia

Una fila por función. Rutas relativas a `app/` o `resources/views/` de la referencia. Las diferencias deliberadas están en [decisiones.md](decisiones.md).


## A. Acceso

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| A1 | `Livewire/Auth/Login, Services/Auth/LoginService` | Inicio de sesión con correo y contraseña; error único para credenciales inválidas; mantener sesión | hecho | `account.test`, `acceso.spec`, `cuentas.spec` |
| A2 | `Middleware/FirstLogin, FirstLoginService` | Sin correo verificado no se entra: mensaje en el login | hecho | `account.test` |
| A3 | `Livewire/Auth/ForgotPassword, ForgotPasswordService` | Pedido de enlace; misma respuesta exista o no la cuenta | hecho | `account.test`, `cuentas.spec` |
| A4 | `Livewire/Auth/ResetPassword, ValidateHashResetService, UpdatePasswordService` | Restablecer o crear contraseña con enlace; reglas de 8 caracteres, mayúscula y número | hecho | `account.test`, `cuentas.spec` |
| A5 | `LogoutService` | Cerrar sesión | hecho | `cuentas.spec` |
| A6 | `routes/web.php, Livewire/Shared/Home, bootstrap/app.php` | Rutas por rol, redirección de inicio y de no autenticados al login | hecho | `acceso.spec` |
| A7 | `Middleware/AccessLog, LogUtils` | Registro de accesos y errores | hecho | sin prueba automática; salida del servidor revisada |
| A8 | `Middleware/XRobotsTag, public/robots.txt` | No indexar | hecho | `acceso.spec` |
| A9 | `views/errors/error` | Página de error y de no encontrado | hecho | `acceso.spec` |

## B. Marco

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| B1 | `livewire/layout/app, components/sidebar, Livewire/Components/Sidebar` | Barra lateral por rol, colapsable y persistente; menú móvil | hecho | `interfaz.spec` |
| B2 | `components/header, Livewire/Components/Header` | Encabezado: nombre, rol, iniciales, menú de usuario | hecho | `cuentas.spec` |
| B3 | `SectionHeader, SidebarRouteUtils` | Título y subtítulo por sección (sin ícono: ver «Diseño visual» en decisiones); título de pestaña | hecho | indirecto, en todos los recorridos |
| B4 | `Header, GetUserUserNotificationService` | Últimas 15 notificaciones con contador de no leídas | hecho | `account.test`, `interfaz.spec` |
| B5 | `MarkReadNotificationService` | Marcar leídas al pasar el cursor | hecho | `account.test`, `interfaz.spec` |
| B6 | `DeleteNotificationService, DeleteAllNotificationsService` | Eliminar una o todas | hecho | `account.test`, `interfaz.spec` |
| B7 | `components/{alert-message,button,icon-button,modal,select-dropdown,dropdown-menu,status-badge,pagination}` | Componentes de interfaz, teclado y foco | hecho | indirecto, en todos los recorridos |

## C. Resumen

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| C1 | `Admin/Dashboard, Admin/DashboardStaticsService` | Contadores del centro, total y total histórico con enlaces filtrados | hecho | `admin.test` |
| C2 | `Doctor/Dashboard, Doctor/DashboardStaticsService` | Contadores del médico | hecho | `admin.test` |

## D. Estudios (administración)

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| D1 | `Admin/Studies, GetStudiesListedService, StudyRepository` | Listado con tiempo restante, incidencias, estudios extra, historia, informe y médico | hecho | `studies.test`, `estudios.spec`, `lib.test` |
| D2 | `StudyFilters` | Filtro por estado y médico; limpiar filtros | hecho | `studies.test`, `estudios.spec` |
| D3 | `BaseStudies::sortBy` | Orden por fecha y paciente | hecho | `studies.test`, `estudios.spec` |
| D4 | `BaseStudies, PaginatorUtils, components/pagination` | Paginación 15/25/50 | hecho | `studies.test`, `estudios.spec`, `lib.test` |
| D5 | `AssingStudyService` | Asignar médico: plazo de 2 días, notificación y correo | hecho | `studies.test`, `flujo.spec` |
| D6 | `Admin/Studies::enableReassign, AssingStudyService` | Reasignar con confirmación; descarta el borrador | hecho | `studies.test`, `interfaz.spec` |
| D7 | `Admin/Studies::bulkAssignStudies, AssingStudyService::bulk` | Asignación múltiple con un solo correo y resultado parcial | hecho | `studies.test`, `estudios.spec` |
| D8 | `SendBackForReviewService` | Solicitar revisión de un informe finalizado | hecho | `studies.test`, `flujo.spec` |
| D9 | `DeleteStudiesService, DeleteStudyJob, DeleteStudyService` | Eliminar en segundo plano: PACS, archivos y base; reversión si falla | hecho | `files.test`, `flujo.spec` |
| D10 | `Admin/Studies::bulkDeleteStudies, syncPendingDeletions` | Eliminación múltiple y aviso al terminar | hecho | `studies.test`, `interfaz.spec` |
| D11 | `Admin/Studies::toggle*` | Selección entre páginas, seleccionar página, fila bloqueada | hecho | `estudios.spec` (selección de página) |
| D12 | `ExportStudiesService` | Exportar a Excel lo filtrado | hecho | `server.test`, `flujo.spec` |

## E. Historia clínica e incidencias

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| E1 | `UploadStudyClinicHistoryService, modal-study-clinic-history` | Descripción y adjuntos (zip, jpg, png, pdf, 100 MB) | hecho | `files.test`, `flujo.spec` |
| E2 | `ClinicFilesDownloaderService` | Ver adjunto | hecho | `files.test`, `flujo.spec`, `acceso.spec` |
| E3 | `GetStudyIncidencesService, components/incidences` | Conversación por estudio: día, hora, color, visto | hecho | `studies.test`, `estudios.spec` |
| E4 | `ReportIncidenceService` | Enviar incidencia | hecho | `studies.test`, `estudios.spec` |
| E5 | `StudyIncideceRepository::markAsReadBy` | Marcar leídas las de la otra parte | hecho | `studies.test`, `estudios.spec` |

## F. Médico

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| F1 | `Doctor/Studies, Doctor/GetStudiesListedService` | Listado propio: asignados e informados | hecho | `studies.test`, `estudios.spec` |
| F2 | `RejectStudyService, modal-reject` | Rechazar con motivo; incidencia y aviso al centro | hecho | `studies.test`, `estudios.spec` |
| F3 | `Doctor/CreateReport, GetStudyService` | Pantalla de informe con datos del paciente, historia, adjuntos e incidencias | hecho | `studies.test`, `flujo.spec` |
| F4 | `CreateReport::assingTemplate` | Aplicar plantilla | hecho | `interfaz.spec` |
| F5 | `CreateReport::saveCurrentWork, HTMLPurifierUtils, HasVisibleText` | Guardar borrador con contenido saneado | hecho | `studies.test`, `flujo.spec` |
| F6 | `CreateReport::saveReport, CreateReportService` | Finalizar informe: estado, notificación y correo | hecho | `studies.test`, `flujo.spec` |
| F7 | `OrthancUtils::weasisPACSConnectorUrlLocal` | Abrir imágenes en Weasis | hecho | `files.test` (protocolo; sin el programa Weasis) |

## G. Médicos (administración)

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| G1 | `Admin/Doctors, GetDoctorsListedService` | Listado | hecho | `admin.test`, `cuentas.spec` |
| G2 | `AddDoctorService, modal-create-doctor` | Alta con correo de creación de contraseña | hecho | `admin.test`, `cuentas.spec` |
| G3 | `UpdateDoctorService, modal-edit-doctor` | Edición | hecho | `admin.test`, `interfaz.spec` |
| G4 | `UpdateIsActiveDoctorService` | Activar y desactivar | hecho | `admin.test`, `cuentas.spec` |
| G5 | `DeleteDoctorService` | Eliminar | hecho | `admin.test`, `cuentas.spec` |

## H. Plantillas

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| H1 | `Admin/Templates, ListTemplateReportService` | Listado | hecho | `admin.test`, `cuentas.spec` |
| H2 | `Admin/CreateTemplate, CreateTemplateReportService` | Alta | hecho | `admin.test`, `cuentas.spec` |
| H3 | `Admin/UpdateTemplate, UpdateTemplateReportService` | Edición | hecho | `admin.test`, `interfaz.spec` |
| H4 | `DeleteTemplateReportService` | Eliminación | hecho | `admin.test`, `cuentas.spec` |

## I. Perfil

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| I1 | `Shared/UserProfile, UpdateProfileInfoService` | Datos de la cuenta y nombre del centro | hecho | `account.test`, `cuentas.spec` |
| I2 | `UserProfile::updatePassword` | Cambiar contraseña | hecho | `account.test`, `interfaz.spec` |

## J. Subida y lotes

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| J1 | `upload-studies, ChunkedUploadController, ChunkedUploadService` | Subir carpeta archivo por archivo con avance y extensiones prohibidas | hecho | `server.test`, `files.test`, `flujo.spec` |
| J2 | `ChunkedUploadCompletedController, ChunkUploadCompletedService` | Cerrar lote y encolar | hecho | `files.test`, `flujo.spec` |
| J3 | `StudiesFolderToCreateBatchJob, DicomFilesParserService, DicomParserUtils` | Leer etiquetas DICOM, agrupar por paciente y enviar al PACS | hecho | `files.test`, `flujo.spec` |
| J4 | `StoreStudiesByPatientIdJob` | Registrar estudios, unir por paciente y detectar repetidos | hecho | `files.test`, `flujo.spec` |
| J5 | `NotifyAndCleanUpJob, ClinicBatchService` | Cerrar lote, borrar temporales y notificar | hecho | `files.test`, `flujo.spec` |
| J6 | `ClinicBatchStudiesStatus, ClinicBatchStatusService` | Estado de lotes: hoy, ayer, esta semana y detalle | hecho | `server.test` (períodos), `flujo.spec` |

## K. Integraciones y operación

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| K1 | `Helpers/API/OrthancAPI` | Cliente de Orthanc | hecho | `files.test` con Orthanc local |
| K2 | `FileDownloaderService` | Descargar DICOM en ZIP | hecho | `files.test`, `flujo.spec` |
| K3 | `GetStudyReportService, pdf/view-report` | Informe en PDF | hecho | `server.test`, `flujo.spec`, `acceso.spec` |
| K4 | `Mail/*, emails/*, SendEmailJob, SendGridTransport` | Correos: cuenta de administración, cuenta de médico, contraseña, asignación, revisión, informado | hecho | `account.test`, `admin.test`, `studies.test`, `flujo.spec`, `sendgrid.test` (red simulada) |
| K5 | `config/horizon, HorizonAuthBasic` | Colas con reintentos y panel para operadores | hecho | `account.test`, `acceso.spec` |
| K6 | `CleanupTemporaryFiles, schedule` | Limpieza horaria de temporales | hecho | `files.test` |
| K7 | `CreateAdminUser` | Alta de empresa y su administrador por consola | hecho | `admin.test`; probado por consola |
| K8 | `health /up` | Control de salud | hecho | `acceso.spec` (arranque) |
| K9 | `docker-compose*, .docker/*` | Entorno Docker de desarrollo y producción | hecho | imagen construida y recorrida en local |

## L. Requisitos nuevos

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| L1 | `(pedido)` | Aislamiento por empresa en servicios y en la base | hecho | `account.test`, `admin.test`, `studies.test`, `files.test`, `acceso.spec` |
| L2 | `(pedido)` | Auditoría de acciones sin datos de pacientes | hecho | `studies.test`, `account.test` |
| L3 | `(pedido)` | Marca configurable | hecho | `interfaz.spec` |
