# Decisiones

Diferencias deliberadas con la referencia y elecciones técnicas. Lo que no figura acá se comporta igual.

## Tecnología

- **MySQL 8**, el motor de la referencia. El `docker-compose.yml` de la raíz (PostgreSQL y Orthanc) no pertenece a este trabajo y no se usa: el entorno está en `docker/compose.dev.yml`, con otros puertos.
- **Drizzle** para el modelo y las migraciones; **BullMQ** para las colas; **sesiones propias** en MySQL en vez de una librería de autenticación, porque solo hay correo y contraseña.
- **pdfmake** en vez de dompdf y **ExcelJS** en vez de PhpSpreadsheet: no necesitan navegador ni procesos externos.
- Los servicios reciben un `Actor` que sale de la sesión. Las claves foráneas compuestas con `clinic_id` impiden mezclar empresas aunque falle el código.
- El rol es una columna de `users` (`admin` o `medico`): la referencia usa Spatie con dos roles fijos.
- Fechas en UTC en la base; se muestran en `APP_TIMEZONE`.

## Diseño visual

- La interfaz no sigue el aspecto de la referencia: usa el sistema visual de `agenda-pro` (paleta tinta y papel, Geist, tarjetas sin borde con sombra, barra lateral oscura, íconos Lucide). Los tokens están en `src/app/globals.css`.
- `BRAND_ACCENT` pinta los botones principales y la barra lateral; tiene que ser un color oscuro, porque lleva texto blanco.
- En el celular, las tablas de estudios, médicos y plantillas pasan a lista.
- No se incorporó el modo oscuro de `agenda-pro`: sería una función nueva.

## Correcciones de seguridad

| Referencia | Acá |
|---|---|
| Varias pantallas de administración no comprueban el rol | Todas las páginas, acciones y rutas lo comprueban en el servidor |
| Adjuntos, historias, incidencias, rechazos, informes, plantillas, médicos y notificaciones se buscan solo por número | Se filtra siempre por empresa y, para el médico, por estudio asignado |
| El enlace de Weasis lleva la clave general del PACS y el documento del paciente | Permiso temporal (60 min sin uso, 12 h máximo) solo para las imágenes de ese estudio; se corta al reasignar o desactivar |
| Orthanc accesible para el visor | Red interna; única salida, el proxy de solo lectura `/visor/dicom-web` |
| Enlaces de contraseña sin vencimiento y guardados en claro; sin enlace, la página falla | Hash en la base, un solo uso, vencen en 60 minutos (7 días para cuentas nuevas) |
| Sin límite de intentos | 5 por minuto por correo y dirección |
| La contraseña inicial viaja al armar el correo | Nadie la conoce: se crea desde el enlace |
| Cambiar la contraseña no pide la actual ni cierra otras sesiones | Pide la actual y cierra las demás |
| Un médico desactivado puede iniciar sesión y la pantalla falla | No entra y pierde la sesión abierta |
| Correo sin verificar controlado solo en el resumen | Se controla al iniciar sesión |
| Registros con correos y datos de pacientes; colas con nombres y rutas | Solo identificadores internos |
| La ruta relativa de subida permite salir de la carpeta | Se valida cada segmento |
| Dos empresas pueden compartir un estudio del PACS | Se rechaza antes de subirlo: «ya está en uso» |
| Adjuntos servidos con el tipo declarado | Se comprueban los primeros bytes y se sirven aislados con CSP |

## Errores corregidos

- **Informe finalizado:** la referencia permite seguir editándolo y cambia el estado antes de verificar de quién es. Acá solo se edita con el estudio «Asignado»; para cambiarlo, el centro solicita la revisión.
- **Eliminar un médico:** la referencia borra sus informes y falla si tiene estudios. Acá se elimina si no tiene historial, y sus pendientes vuelven a «Sin asignar»; si lo tiene, se indica desactivarlo.
- **Asignar:** solo estudios sin asignar o asignados sin informar. La referencia acepta uno informado y borra su informe.
- **Lotes:** la referencia puede dar por completo un lote con fallas y no avisar. Acá cada paciente se procesa aparte, el aviso resume lo correcto y lo fallido, y un aviso perdido se reintenta cada hora.
- **Estudios repetidos:** el aviso «Algunos ya existían» busca un texto que nunca se guarda. Acá usa un campo propio.
- **Total histórico del médico:** compara el número de médico con el de usuario. Corregido.
- **Excel:** nunca muestra «Rechazado». Corregido.
- **Adjuntos con el mismo nombre:** se pisaban. Ahora tienen clave propia.
- **Más imágenes para un paciente existente:** no llegaban al ZIP. Ahora se copian siempre.
- **«Descargar PDF»** en el editor abría el visor. Ahora descarga el PDF, también del borrador propio.
- **Tiempo restante vencido:** mostraba un valor positivo. Ahora dice «Vencido».
- **Errores de perfil y de subida** que no se veían ahora se muestran.
- El correo se guarda en minúsculas y no distingue mayúsculas al iniciar sesión.

## Diferencias menores

- La carga envía cada archivo como cuerpo del pedido, sin copias en disco. Máximo 2 GB por archivo.
- El ZIP se arma durante la descarga; no se guarda. Por eso la limpieza horaria no borra temporales del disco: quita subidas abandonadas, sesiones y enlaces vencidos.
- El enlace al ZIP existe como ruta, sin botón, igual que en la referencia.
- El visor abre las imágenes del estudio y no todas las del documento del paciente.
- `/queues` reemplaza a Horizon. Solo reintenta correos: el resto se repite desde su pantalla.
- La barra del editor oculta los formatos que el saneador descarta.
- Se omitió el gráfico circular del resumen: tenía números fijos y no se mostraba.
- La referencia no tiene firma digital, versiones de informe, facturación ni métricas: no se agregaron.

## Pendientes conocidos

- `npm audit` marca dependencias transitivas de ExcelJS y archiver. ExcelJS solo escribe planillas y archiver solo comprime: no procesan archivos ajenos.
- SendGrid está implementado pero no se probó contra el servicio real; en desarrollo los correos van a Mailpit.
- Weasis no se probó como programa instalado: se probaron las consultas DICOMweb que hace a través del proxy.
