# Portal Cajero / Recepcionista — Veterinaria (Fase 1, MVP)

Frontend SPA en **React + Vite + TypeScript + Tailwind CSS v4**. Usa datos de ejemplo en memoria (`src/data/mock.ts` y `src/store.tsx`) listos para reemplazarse por llamadas al backend Spring Boot (`com.veterinaria.*`).

## Ejecutar (Windows / PowerShell)

```powershell
npm install
npm run dev
```

Abre http://localhost:5173 (redirige a `/caja/inicio`).

## Rutas

| Ruta | Vista |
| --- | --- |
| `/caja/inicio` | Tablero operativo |
| `/caja/recepcion` | Sala de espera + Agenda general (Día/Semana) + wizard de agendar/reagendar |
| `/caja/ordenes` | Bandeja de órdenes `PENDIENTE_COBRO` |
| `/caja/cobrar/:idOrden` | Liquidación / POS (pagos mixtos, productos de tienda) + ticket |
| `/caja/venta-directa` | POS sin cita (`id_cita = NULL`) |
| `/caja/historial` | Historial, detalle congelado (snapshots), reimpresión, cancelación |
| `/caja/clientes` | Directorio de clientes y mascotas (sin datos clínicos) + alta/edición |
| `/caja/catalogo` | Servicios, tarifas por especie/peso y productos de tienda |
| `/caja/notificaciones` | Centro de notificaciones IN_APP |
| `/caja/perfil` | Mi perfil y seguridad |

## Estructura

```
src/
  types.ts            # Modelos alineados a las tablas del documento
  store.tsx           # Estado en memoria (reemplazar por API)
  data/mock.ts        # Datos de ejemplo
  components/         # Layout, ui, AgendarModal, TicketModal
  pages/              # Una vista por ruta
```

## Reglas del documento implementadas

- POS reutilizable para orden clínica y venta directa de tienda.
- Pagos mixtos (EFECTIVO/TARJETA/TRANSFERENCIA): el cierre solo se habilita si la suma cubre el total; cambio solo sobre efectivo.
- Partidas clínicas (`SERVICIO`, `INSUMO_CLINICO`) bloqueadas; solo `PRODUCTO_TIENDA` descuenta stock (`SALIDA_VENTA`).
- Recibo e historial muestran `descripcion_snapshot` y `precio_unitario_snapshot`.
- Clientes y mascotas sin acceso a consultas SOAP, antecedentes ni recetas.
