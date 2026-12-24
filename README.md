# Portal de telerradiología

Next.js 16, MySQL 8, Redis (BullMQ), MinIO y Orthanc. Estado por función en [docs/paridad.md](docs/paridad.md);
diferencias con la referencia en [docs/decisiones.md](docs/decisiones.md).

## Desarrollo

Requiere Node 24 y Docker.

```bash
pnpm install
cp .env.example .env
npm run infra        # MySQL 3307, Redis 6380, MinIO 9100, Orthanc 8043, Mailpit 8026 (solo 127.0.0.1)
npm run db:migrate
npm run db:seed      # datos ficticios, solo en una base local
npm run dev          # http://localhost:3000
npm run worker       # en otra terminal: sin él no se procesan lotes, correos ni eliminaciones
```

Los correos se ven en http://localhost:8026.

| Cuenta | Rol | Empresa |
|---|---|---|
| `admin@norte.test` | Centro médico | Norte |
| `medico1@norte.test`, `medico2@norte.test` | Médico | Norte |
| `medico3@norte.test` | Médico desactivado | Norte |
| `admin@sur.test` | Centro médico | Sur |
| `medico1@sur.test`, `medico2@sur.test` | Médico | Sur |

Contraseña de todas: `Demo1234`. Los estudios precargados no tienen imágenes: para probar el visor o el ZIP hay que subir una carpeta DICOM.

## Pruebas

```bash
npm run lint && npm run typecheck
npm test                          # unidad e integración, contra los servicios locales (base portal_test)
npm run build && npm run e2e      # recorridos en Chrome (base portal_e2e, puerto 3200)
```

## Consola

```bash
npm run app create-admin          # alta de una empresa y su administrador
npm run app cleanup -- --hours=2  # limpieza manual; también corre cada hora
```

## Producción

```bash
cp docker/.env.prod.example docker/.env.prod   # completar
docker compose -f docker/compose.prod.yml --env-file docker/.env.prod up -d --build
docker compose -f docker/compose.prod.yml --env-file docker/.env.prod exec web node dist/commands/index.cjs create-admin
```

Solo se publica la web en `127.0.0.1`. Delante hace falta un proxy con HTTPS que defina `X-Forwarded-For`, admita cuerpos grandes
y no acumule las subidas en memoria. Orthanc, MySQL, Redis y MinIO quedan en una red interna. Falta definir las copias de seguridad.

Las cuentas indicadas en `OPERATOR_EMAILS` pueden ver el estado de las colas en `/queues`.
