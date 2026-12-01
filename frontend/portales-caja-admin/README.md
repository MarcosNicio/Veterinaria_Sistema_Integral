# Portales Veterinaria — Cajero/Recepcionista y Administrador (Fase 1, MVP)

Frontend SPA en **React + Vite + TypeScript + Tailwind CSS v4**. Un solo proyecto con un portal por rol.
Usa datos de ejemplo en memoria, listos para reemplazarse por llamadas al backend Spring Boot (`com.veterinaria.*`).

## Ejecutar (Windows / PowerShell)

```powershell
npm install
npm run dev
```

Abre http://localhost:5173 → pantalla provisional de acceso para elegir el portal.

## Estructura

```
src/
  App.tsx              # Rutas de todos los roles
  shared/              # ui.tsx (componentes), toast.tsx, Acceso.tsx (selector provisional de rol)
  caja/                # Rol Cajero / Recepcionista  → /caja/*
    types.ts · store.tsx · data/mock.ts · components/ · pages/
  admin/               # Rol Administrador           → /admin/*
    types.ts · store.tsx · util.ts · data/mock.ts · components/AdminLayout.tsx · pages/
```

Para añadir otro rol (p. ej. `veterinario`), crea `src/<rol>/` con su propio store/layout/pages y registra un bloque de rutas en `App.tsx`.

## Rutas

### Administrador
| Ruta | Vista |
| --- | --- |
| `/admin/inicio` | Panel de control: stock mínimo, citas del día, ingresos, jornada, notificaciones |
| `/admin/usuarios` | Cuentas y accesos (CRUD, roles, restablecer contraseña, baja lógica) |
| `/admin/personal/horarios` | Turnos semanales (validados contra horario de clínica) + bloqueos |
| `/admin/servicios` | Servicios y Categorías + matriz de tarifas (sin traslapes) |
| `/admin/inventario` | Productos, Entrada/Ajuste y Kardex auditable |
| `/admin/clinica` | Horarios, tipos de consultorio y consultorios |
| `/admin/citas` | Monitor global: tabla paginada + KPIs + CSV · matriz de ocupación · drawer de rescate |
| `/admin/auditoria` | Órdenes/pagos (snapshots) y monitor de notificaciones con reintento |
| `/admin/reportes` | Reportes y analítica (**Fase 2 — proyectado**) |
| `/admin/perfil` | Mi perfil y rotación de la contraseña inicial |

### Cajero / Recepcionista
`/caja/inicio`, `/caja/recepcion`, `/caja/ordenes`, `/caja/cobrar/:idOrden`, `/caja/venta-directa`, `/caja/historial`, `/caja/clientes`, `/caja/catalogo`, `/caja/notificaciones`, `/caja/perfil`.

## Reglas de negocio implementadas (Administrador)

1. Aviso y flujo guiado para rotar `Admin123!` (banner global + `/admin/perfil`).
2. Monitor de citas con filtros combinables, KPIs sobre el filtro activo y exportación CSV (listo para mapear a `GET /api/admin/citas` paginado).
3. Reasignar veterinario/consultorio valida traslapes, bloqueos, turnos y tipo de consultorio (`validarAsignacion` en `admin/store.tsx` ≈ `DisponibilidadService`). Sin contenido clínico (SOAP/recetas).
4. “Dar de baja” = `activo = FALSE`, nunca borrado físico.
5. Tarifas: `peso_min < peso_max`, sin traslapes por `(servicio, especie)`, `precio_base` como respaldo.
6. Turnos del personal solo en días laborables y dentro del horario de la clínica (se muestra como referencia).
7. `stock_actual` no es editable en el formulario de producto; solo vía Entrada/Ajuste, que genera el registro de Kardex.
8. Avisos de que los nuevos precios no alteran recibos históricos (snapshots).

## Siguiente paso: conectar el backend

Cada `store.tsx` concentra el estado y las acciones. Sustituye cada acción por una llamada a la API (y el estado inicial por un fetch) sin tocar las páginas.
