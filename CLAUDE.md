@AGENTS.md

# Portal de telerradiología (Next.js)

Recreación del portal Laravel de referencia (`../portal-medico (copia)`, **solo lectura**).
El código de la referencia es la fuente de verdad; `docs/paridad.md` lleva el estado por función
y `docs/decisiones.md` las diferencias deliberadas.

## Límites

- No modificar la referencia. No conectarse a producción ni a servicios externos reales.
- No copiar nombre, logo, dominios, credenciales ni datos del cliente. La marca sale de `src/config/brand.ts`.
- Sin datos de pacientes en URLs, logs, colas ni auditoría: solo identificadores internos.
- Orthanc no se publica: el visor pasa por el proxy `/visor/dicom-web`.

## Arquitectura

- `src/app`: rutas. Páginas de servidor + componentes cliente; las mutaciones son server actions finas.
- `src/server/services`: lógica de negocio. Cada función recibe un `Actor` (usuario, rol, empresa)
  que sale de la sesión, nunca del cliente. **Toda consulta filtra por `actor.clinicId`.**
- `src/server/jobs` + `src/server/worker.ts`: colas BullMQ (`uploads`, `emails`, `default`) y tareas programadas.
- `src/lib`: funciones puras compartidas entre servidor y cliente.
- Empresa = `clinics`. Las claves foráneas compuestas `(clinic_id, …)` impiden mezclar empresas en la base.
- Sin Cache Components: todo es por usuario y por pedido.

## Convenciones

- Colores solo por tokens de `globals.css`; estados con `data-tone` (`bg-tone`, `text-tone-ink`), siempre junto a una palabra. Tarjetas con `<Card>`, modales con `<Modal>`, mensajes con `<AlertMessage>` o `toast()`. Íconos de `lucide-react`.
- El sistema visual es el de `../agenda-pro` (ver `docs/decisiones.md`). Un solo botón principal por pantalla; el resto, `outline`, `surface`, `accent` o `ghost`.
- Texto: español neutro e impersonal. Acciones en infinitivo; éxito «Estudio asignado.»;
  error «No se pudo + acción. + qué hacer.»; validación «{Campo} es obligatorio.»; vacío «No hay {elementos}.».
  Mayúscula de oración, sin emojis ni exclamaciones, plurales reales, fechas dd/mm/aaaa y hora de 24 h.
- Sin `aria-*` decorativo (decisión de la referencia); foco visible en todo lo interactivo.
- Pocos comentarios: solo decisiones que no se deducen del código.

## Comandos

`npm run infra` · `npm run dev` · `npm run worker` · `npm test` · `npm run e2e` · `npm run lint` · `npm run typecheck` · `npm run build`
