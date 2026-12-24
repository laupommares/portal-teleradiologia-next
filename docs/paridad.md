# Paridad con la referencia

Una fila por función. Rutas relativas a `app/` o `resources/views/` de la referencia. Las diferencias deliberadas están en [decisiones.md](decisiones.md).


## A. Acceso

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| A1 | `Livewire/Auth/Login, Services/Auth/LoginService` | Inicio de sesión con correo y contraseña; error único para credenciales inválidas; mantener sesión | pendiente | — |
| A2 | `Middleware/FirstLogin, FirstLoginService` | Sin correo verificado no se entra: mensaje en el login | pendiente | — |
| A3 | `Livewire/Auth/ForgotPassword, ForgotPasswordService` | Pedido de enlace; misma respuesta exista o no la cuenta | pendiente | — |
| A4 | `Livewire/Auth/ResetPassword, ValidateHashResetService, UpdatePasswordService` | Restablecer o crear contraseña con enlace; reglas de 8 caracteres, mayúscula y número | pendiente | — |
| A5 | `LogoutService` | Cerrar sesión | pendiente | — |
| A6 | `routes/web.php, Livewire/Shared/Home, bootstrap/app.php` | Rutas por rol, redirección de inicio y de no autenticados al login | pendiente | — |
| A7 | `Middleware/AccessLog, LogUtils` | Registro de accesos y errores | pendiente | — |
| A8 | `Middleware/XRobotsTag, public/robots.txt` | No indexar | pendiente | — |
| A9 | `views/errors/error` | Página de error y de no encontrado | pendiente | — |

## B. Marco

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| B1 | `livewire/layout/app, components/sidebar, Livewire/Components/Sidebar` | Barra lateral por rol, colapsable y persistente; menú móvil | pendiente | — |
| B2 | `components/header, Livewire/Components/Header` | Encabezado: nombre, rol, iniciales, menú de usuario | pendiente | — |
| B3 | `SectionHeader, SidebarRouteUtils` | Título, ícono y subtítulo por sección; título de pestaña | pendiente | — |
| B4 | `Header, GetUserUserNotificationService` | Últimas 15 notificaciones con contador de no leídas | pendiente | — |
| B5 | `MarkReadNotificationService` | Marcar leídas al pasar el cursor | pendiente | — |
| B6 | `DeleteNotificationService, DeleteAllNotificationsService` | Eliminar una o todas | pendiente | — |
| B7 | `components/{alert-message,button,icon-button,modal,select-dropdown,dropdown-menu,status-badge,pagination}` | Componentes de interfaz, teclado y foco | pendiente | — |

## C. Resumen

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| C1 | `Admin/Dashboard, Admin/DashboardStaticsService` | Contadores del centro, total y total histórico con enlaces filtrados | pendiente | — |
| C2 | `Doctor/Dashboard, Doctor/DashboardStaticsService` | Contadores del médico | pendiente | — |

## D. Estudios (administración)

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| D1 | `Admin/Studies, GetStudiesListedService, StudyRepository` | Listado con tiempo restante, incidencias, estudios extra, historia, informe y médico | pendiente | — |
| D2 | `StudyFilters` | Filtro por estado y médico; limpiar filtros | pendiente | — |
| D3 | `BaseStudies::sortBy` | Orden por fecha y paciente | pendiente | — |
| D4 | `BaseStudies, PaginatorUtils, components/pagination` | Paginación 15/25/50 | pendiente | — |
| D5 | `AssingStudyService` | Asignar médico: plazo de 2 días, notificación y correo | pendiente | — |
| D6 | `Admin/Studies::enableReassign, AssingStudyService` | Reasignar con confirmación; descarta el borrador | pendiente | — |
| D7 | `Admin/Studies::bulkAssignStudies, AssingStudyService::bulk` | Asignación múltiple con un solo correo y resultado parcial | pendiente | — |
| D8 | `SendBackForReviewService` | Solicitar revisión de un informe finalizado | pendiente | — |
| D9 | `DeleteStudiesService, DeleteStudyJob, DeleteStudyService` | Eliminar en segundo plano: PACS, archivos y base; reversión si falla | pendiente | — |
| D10 | `Admin/Studies::bulkDeleteStudies, syncPendingDeletions` | Eliminación múltiple y aviso al terminar | pendiente | — |
| D11 | `Admin/Studies::toggle*` | Selección entre páginas, seleccionar página, fila bloqueada | pendiente | — |
| D12 | `ExportStudiesService` | Exportar a Excel lo filtrado | pendiente | — |

## E. Historia clínica e incidencias

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| E1 | `UploadStudyClinicHistoryService, modal-study-clinic-history` | Descripción y adjuntos (zip, jpg, png, pdf, 100 MB) | pendiente | — |
| E2 | `ClinicFilesDownloaderService` | Ver adjunto | pendiente | — |
| E3 | `GetStudyIncidencesService, components/incidences` | Conversación por estudio: día, hora, color, visto | pendiente | — |
| E4 | `ReportIncidenceService` | Enviar incidencia | pendiente | — |
| E5 | `StudyIncideceRepository::markAsReadBy` | Marcar leídas las de la otra parte | pendiente | — |

## F. Médico

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| F1 | `Doctor/Studies, Doctor/GetStudiesListedService` | Listado propio: asignados e informados | pendiente | — |
| F2 | `RejectStudyService, modal-reject` | Rechazar con motivo; incidencia y aviso al centro | pendiente | — |
| F3 | `Doctor/CreateReport, GetStudyService` | Pantalla de informe con datos del paciente, historia, adjuntos e incidencias | pendiente | — |
| F4 | `CreateReport::assingTemplate` | Aplicar plantilla | pendiente | — |
| F5 | `CreateReport::saveCurrentWork, HTMLPurifierUtils, HasVisibleText` | Guardar borrador con contenido saneado | pendiente | — |
| F6 | `CreateReport::saveReport, CreateReportService` | Finalizar informe: estado, notificación y correo | pendiente | — |
| F7 | `OrthancUtils::weasisPACSConnectorUrlLocal` | Abrir imágenes en Weasis | pendiente | — |

## G. Médicos (administración)

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| G1 | `Admin/Doctors, GetDoctorsListedService` | Listado | pendiente | — |
| G2 | `AddDoctorService, modal-create-doctor` | Alta con correo de creación de contraseña | pendiente | — |
| G3 | `UpdateDoctorService, modal-edit-doctor` | Edición | pendiente | — |
| G4 | `UpdateIsActiveDoctorService` | Activar y desactivar | pendiente | — |
| G5 | `DeleteDoctorService` | Eliminar | pendiente | — |

## H. Plantillas

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| H1 | `Admin/Templates, ListTemplateReportService` | Listado | pendiente | — |
| H2 | `Admin/CreateTemplate, CreateTemplateReportService` | Alta | pendiente | — |
| H3 | `Admin/UpdateTemplate, UpdateTemplateReportService` | Edición | pendiente | — |
| H4 | `DeleteTemplateReportService` | Eliminación | pendiente | — |

## I. Perfil

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| I1 | `Shared/UserProfile, UpdateProfileInfoService` | Datos de la cuenta y nombre del centro | pendiente | — |
| I2 | `UserProfile::updatePassword` | Cambiar contraseña | pendiente | — |

## J. Subida y lotes

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| J1 | `upload-studies, ChunkedUploadController, ChunkedUploadService` | Subir carpeta archivo por archivo con avance y extensiones prohibidas | pendiente | — |
| J2 | `ChunkedUploadCompletedController, ChunkUploadCompletedService` | Cerrar lote y encolar | pendiente | — |
| J3 | `StudiesFolderToCreateBatchJob, DicomFilesParserService, DicomParserUtils` | Leer etiquetas DICOM, agrupar por paciente y enviar al PACS | pendiente | — |
| J4 | `StoreStudiesByPatientIdJob` | Registrar estudios, unir por paciente y detectar repetidos | pendiente | — |
| J5 | `NotifyAndCleanUpJob, ClinicBatchService` | Cerrar lote, borrar temporales y notificar | pendiente | — |
| J6 | `ClinicBatchStudiesStatus, ClinicBatchStatusService` | Estado de lotes: hoy, ayer, esta semana y detalle | pendiente | — |

## K. Integraciones y operación

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| K1 | `Helpers/API/OrthancAPI` | Cliente de Orthanc | pendiente | — |
| K2 | `FileDownloaderService` | Descargar DICOM en ZIP | pendiente | — |
| K3 | `GetStudyReportService, pdf/view-report` | Informe en PDF | pendiente | — |
| K4 | `Mail/*, emails/*, SendEmailJob, SendGridTransport` | Correos: cuenta de administración, cuenta de médico, contraseña, asignación, revisión, informado | pendiente | — |
| K5 | `config/horizon, HorizonAuthBasic` | Colas con reintentos y panel para operadores | pendiente | — |
| K6 | `CleanupTemporaryFiles, schedule` | Limpieza horaria de temporales | pendiente | — |
| K7 | `CreateAdminUser` | Alta de empresa y su administrador por consola | pendiente | — |
| K8 | `health /up` | Control de salud | pendiente | — |
| K9 | `docker-compose*, .docker/*` | Entorno Docker de desarrollo y producción | pendiente | — |

## L. Requisitos nuevos

| # | Origen | Comportamiento | Estado | Test |
|---|---|---|---|---|
| L1 | `(pedido)` | Aislamiento por empresa en servicios y en la base | pendiente | — |
| L2 | `(pedido)` | Auditoría de acciones sin datos de pacientes | pendiente | — |
| L3 | `(pedido)` | Marca configurable | pendiente | — |
