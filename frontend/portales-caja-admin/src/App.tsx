import { Navigate, Route, Routes } from 'react-router-dom'
import Acceso from './shared/Acceso'
import { RequireRol } from './shared/auth'

// Rol Cajero / Recepcionista
import { StoreProvider } from './caja/store'
import CajaLayout from './caja/components/Layout'
import CajaInicio from './caja/pages/Inicio'
import Recepcion from './caja/pages/Recepcion'
import Ordenes from './caja/pages/Ordenes'
import Cobrar from './caja/pages/Cobrar'
import Historial from './caja/pages/Historial'
import Clientes from './caja/pages/Clientes'
import Catalogo from './caja/pages/Catalogo'
import CajaNotificaciones from './caja/pages/Notificaciones'
import CajaPerfil from './caja/pages/Perfil'

// Rol Administrador
import { AdminProvider } from './admin/store'
import AdminLayout from './admin/components/AdminLayout'
import AdminInicio from './admin/pages/Inicio'
import Usuarios from './admin/pages/Usuarios'
import Horarios from './admin/pages/Horarios'
import Servicios from './admin/pages/Servicios'
import Inventario from './admin/pages/Inventario'
import Clinica from './admin/pages/Clinica'
import MonitorCitas from './admin/pages/Citas'
import Auditoria from './admin/pages/Auditoria'
import Reportes from './admin/pages/Reportes'
import AdminPerfil from './admin/pages/Perfil'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Acceso />} />

      <Route element={<RequireRol rol="CAJERO" />}>
      <Route path="/caja" element={<StoreProvider><CajaLayout /></StoreProvider>}>
        <Route index element={<Navigate to="inicio" replace />} />
        <Route path="inicio" element={<CajaInicio />} />
        <Route path="recepcion" element={<Recepcion />} />
        <Route path="ordenes" element={<Ordenes />} />
        <Route path="cobrar/:idOrden" element={<Cobrar />} />
        <Route path="venta-directa" element={<Cobrar />} />
        <Route path="historial" element={<Historial />} />
        <Route path="clientes" element={<Clientes />} />
        <Route path="catalogo" element={<Catalogo />} />
        <Route path="notificaciones" element={<CajaNotificaciones />} />
        <Route path="perfil" element={<CajaPerfil />} />
      </Route>
      </Route>

      <Route element={<RequireRol rol="ADMIN" />}>
      <Route path="/admin" element={<AdminProvider><AdminLayout /></AdminProvider>}>
        <Route index element={<Navigate to="inicio" replace />} />
        <Route path="inicio" element={<AdminInicio />} />
        <Route path="usuarios" element={<Usuarios />} />
        <Route path="personal/horarios" element={<Horarios />} />
        <Route path="servicios" element={<Servicios />} />
        <Route path="inventario" element={<Inventario />} />
        <Route path="clinica" element={<Clinica />} />
        <Route path="citas" element={<MonitorCitas />} />
        <Route path="auditoria" element={<Auditoria />} />
        <Route path="reportes" element={<Reportes />} />
        <Route path="perfil" element={<AdminPerfil />} />
      </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
