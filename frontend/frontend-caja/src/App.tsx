import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Inicio from './pages/Inicio'
import Recepcion from './pages/Recepcion'
import Ordenes from './pages/Ordenes'
import Cobrar from './pages/Cobrar'
import Historial from './pages/Historial'
import Clientes from './pages/Clientes'
import Catalogo from './pages/Catalogo'
import Notificaciones from './pages/Notificaciones'
import Perfil from './pages/Perfil'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/caja/inicio" replace />} />
      <Route path="/caja" element={<Layout />}>
        <Route index element={<Navigate to="inicio" replace />} />
        <Route path="inicio" element={<Inicio />} />
        <Route path="recepcion" element={<Recepcion />} />
        <Route path="ordenes" element={<Ordenes />} />
        <Route path="cobrar/:idOrden" element={<Cobrar />} />
        <Route path="venta-directa" element={<Cobrar />} />
        <Route path="historial" element={<Historial />} />
        <Route path="clientes" element={<Clientes />} />
        <Route path="catalogo" element={<Catalogo />} />
        <Route path="notificaciones" element={<Notificaciones />} />
        <Route path="perfil" element={<Perfil />} />
      </Route>
      <Route path="*" element={<Navigate to="/caja/inicio" replace />} />
    </Routes>
  )
}
