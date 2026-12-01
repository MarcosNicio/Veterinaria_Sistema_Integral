# Sistema Integral de Gestión Veterinaria

Sistema web para una clínica veterinaria: citas, expediente clínico, inventario, caja y portales por rol.

| Carpeta | Contenido |
|---|---|
| `backend/` | API REST en Spring Boot 4 / Java 21 con PostgreSQL y JWT. Ver [`backend/README.md`](backend/README.md) para crear la base de datos. |
| `frontend/` | Portal del **cliente** y del **veterinario** (React + Vite) conectados a la API. |
| `frontend/portales-caja-admin/` | Portales de **caja/recepción** y **administración** (React + TypeScript). *Aún con datos de ejemplo; conexión a la API pendiente.* |
| `frontend/frontend-caja/` | Copia previa del portal de caja (sin cambios). |

## Puesta en marcha

### 1. Backend
```bash
cd backend
# Crea la base según backend/README.md y ejecuta:
DB_PASSWORD=<tu_contraseña_de_postgres> ./mvnw spring-boot:run     # http://localhost:8080
```
Swagger: `http://localhost:8080/swagger-ui.html`. Variables útiles: `DB_URL`, `DB_USERNAME`, `CORS_ALLOWED_ORIGINS`, `UPLOADS_MASCOTAS_DIR`.

### 2. Frontend (cliente y veterinario)
```bash
cd frontend
cp .env.example .env     # VITE_API_URL=http://localhost:8080
npm install
npm run dev              # http://localhost:5173
```
Entra con una cuenta de cliente (puedes crearla en `/registro`) o de veterinario (la crea el administrador).

## Qué incluye el portal del cliente
Inicio con próximas citas, pagos pendientes y vacunas; citas (lista y calendario, agendar con horarios reales, cancelar con motivo); mascotas (alta, edición, foto, baja/reactivación); expediente (historial SOAP, recetas con PDF, carnet); **Recetas y Carnet** consolidado; pagos con **pago en línea simulado** y recibos PDF; clínica, médicos y tarifas; notificaciones; perfil, contraseña y responsables extra.

## Portal del veterinario
Jornada, agenda, pacientes (EHR), consulta SOAP con receta, carnet e insumos que se envía de una sola vez y genera la orden de cobro. La disponibilidad y los bloqueos son de solo lectura (los administra el administrador).

## Notas
- Los pagos en línea son una simulación: no se recibe ni guarda número de tarjeta completo ni CVV.
- Las fotos de mascotas se guardan en `backend/uploads/mascotas/` (carpeta configurable) y no se versionan.
