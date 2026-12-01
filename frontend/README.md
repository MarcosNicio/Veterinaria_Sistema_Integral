# Frontend — Veterinaria

App web única en **React 19 + Vite + TypeScript**, conectada a la API de Spring Boot. Un solo inicio de sesión (`/login`) y un portal por rol.

## Ejecutar

```powershell
cp .env.example .env     # VITE_API_URL=http://localhost:8080
npm install
npm run dev              # http://localhost:5173
npm run build            # tsc + vite build
```

## Estructura

```
src/
  main.tsx            # Elige la mitad de la app según la ruta (/admin, /caja → personal; el resto → cliente)
  PersonalApp.tsx     # Caja y administración (Tailwind CSS v4)
  App.tsx             # Rutas de /caja/* y /admin/*
  admin/ · caja/      # Portales del personal (store.tsx, pages/, components/)
  shared/             # api.ts (cliente HTTP con JWT), auth.tsx, ui.tsx, toast.tsx
  cliente/            # Cliente y veterinario (JSX, CSS propio)
    ClienteApp.jsx · app/App.jsx (rutas /login, /registro, /cliente/*, /veterinario/*)
```

## Inicio de sesión único

`/login` autentica con `POST /api/auth/login` y envía al portal según el rol: `CLIENTE` → `/cliente/inicio`, `VETERINARIO` → `/veterinario/inicio`, `CAJERO` → `/caja/inicio`, `ADMIN` → `/admin/inicio`. El token se guarda en `localStorage` (`veterinaria.token`). Las dos mitades usan estilos distintos, por eso entrar o salir del portal del personal recarga la página para que no se mezclen.

## Rutas del personal

| Ruta | Vista |
| --- | --- |
| `/admin/inicio` | Panel de control |
| `/admin/usuarios` | Cuentas y personal |
| `/admin/personal/horarios` | Turnos y bloqueos |
| `/admin/servicios` | Servicios, categorías y tarifas |
| `/admin/inventario` | Productos, entradas/ajustes y kardex |
| `/admin/clinica` | Horarios, tipos de consultorio y consultorios |
| `/admin/citas` | Monitor global de citas |
| `/admin/auditoria` | Órdenes, pagos y notificaciones |
| `/admin/reportes` | Reportes y analítica (calculados en el navegador) |
| `/caja/*` | Inicio, recepción, órdenes, cobro, venta directa, historial, clientes, catálogo, notificaciones, perfil |

Las pantallas de caja y administración son responsivas: en pantallas pequeñas el menú lateral se abre con el botón de hamburguesa.
