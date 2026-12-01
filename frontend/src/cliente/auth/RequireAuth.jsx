import { Navigate, Outlet, useLocation } from "react-router-dom";
import { rutaInicioPorRol, useAuth } from "./AuthContext.jsx";

// Protege un grupo de rutas: exige sesión y, opcionalmente, un rol concreto.
export default function RequireAuth({ rol }) {
  const { usuario, cargando } = useAuth();
  const location = useLocation();
  if (cargando) return <p className="demo-notice" role="status">Cargando…</p>;
  if (!usuario) return <Navigate to="/login" replace state={{ desde: location.pathname }} />;
  if (rol && usuario.rol !== rol && (usuario.rol === "CAJERO" || usuario.rol === "ADMIN")) { window.location.replace(rutaInicioPorRol(usuario.rol)); return null; }
  if (rol && usuario.rol !== rol) return <Navigate to={rutaInicioPorRol(usuario.rol)} replace />;
  return <Outlet />;
}
