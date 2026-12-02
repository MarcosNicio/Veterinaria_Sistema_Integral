import { CargaVista } from "../../shared/CargaVista.tsx";
import { useState } from "react";
import {
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  CreditCard,
  Heart,
  LayoutDashboard,
  Menu,
  PawPrint,
  Settings,
  Stethoscope,
} from "lucide-react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { api } from "../api/client.js";
import { useApi } from "../api/useApi.js";

const navigation = [
  { label: "Inicio", to: "/cliente/inicio", icon: LayoutDashboard, end: true },
  { label: "Mis citas", to: "/cliente/citas", icon: CalendarDays },
  { label: "Mis mascotas", to: "/cliente/mascotas", icon: PawPrint },
  { label: "Mis pagos", to: "/cliente/pagos", icon: CreditCard },
  { label: "Clínica y Médicos", to: "/cliente/clinica", icon: Stethoscope },
  { label: "Recetas y Carnet", to: "/cliente/recetas-y-carnet", icon: ClipboardList },
];

function formatoFecha(iso) {
  return iso ? new Date(iso).toLocaleString("es-MX", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
}

function NotificationPopover({ onClose, notificaciones }) {
  return (
    <div className="notification-popover">
      <div className="notification-popover-heading">
        <strong>Notificaciones</strong>
        <span>{notificaciones.length} avisos</span>
      </div>
      {notificaciones.length === 0 && <p className="notification-popover-empty">Sin avisos por ahora.</p>}
      {notificaciones.slice(0, 3).map((notification) => (
        <Link
          to={notification.destino}
          className="notification-popover-item"
          key={notification.idNotificacion}
          onClick={onClose}
        >
          <span className="notification-dot" />
          <span><strong>{notification.titulo}</strong><small>{notification.mensaje}</small><small>{formatoFecha(notification.fechaEnvio)}</small></span>
        </Link>
      ))}
      <Link to="/cliente/notificaciones" className="notification-popover-all" onClick={onClose}>Ver todas las notificaciones</Link>
    </div>
  );
}

export default function ClienteLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { usuario, cerrarSesion } = useAuth();
  const { datos: notificaciones } = useApi(() => api("/api/notificaciones/mis-notificaciones"), [location.pathname]);
  const avisos = notificaciones ?? [];
  const cliente = usuario?.cliente;
  const iniciales = `${cliente?.nombre?.[0] ?? ""}${cliente?.apellidos?.[0] ?? ""}`.toUpperCase() || "?";

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? "sidebar-open" : ""} ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
        <div className="sidebar-header">
          <Link className="brand" to="/cliente/inicio" aria-label="Petscop, inicio">
            <span className="brand-mark"><PawPrint size={20} strokeWidth={2.2} /></span>
            <span>Petscop</span>
          </Link>
          <button
            className="sidebar-toggle"
            type="button"
            aria-label={sidebarCollapsed ? "Expandir barra lateral" : "Contraer barra lateral"}
            title={sidebarCollapsed ? "Expandir barra lateral" : "Contraer barra lateral"}
            onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
          >
            {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>
        <nav className="main-nav" aria-label="Navegación principal">
          {navigation.map(({ label, to, icon: Icon, end }) => (
            <NavLink
              className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}
              end={end}
              key={to}
              onClick={() => setMobileNavOpen(false)}
              title={sidebarCollapsed ? label : undefined}
              to={to}
            >
              <Icon size={20} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon"><CircleHelp size={20} /></span>
            <div><strong>¿Necesitas ayuda?</strong><span>Estamos para ti y tus mascotas.</span><a href="mailto:contacto@veterinaria.com">Contáctanos</a></div>
          </div>
        </div>
      </aside>

      <main className={`main-area ${sidebarCollapsed ? "main-area-collapsed" : ""}`}>
        <header className="topbar">
          <button className="icon-button mobile-menu-button" type="button" aria-label="Abrir menú" onClick={() => setMobileNavOpen((open) => !open)}>
            <Menu size={20} />
          </button>
          <div className="topbar-title"><span>Veterinaria</span></div>
          <div className="topbar-actions">
            <div className="topbar-popover-anchor">
              <button
                className="icon-button notification-button"
                type="button"
                aria-label="Notificaciones"
                aria-expanded={notificationsOpen}
                onClick={() => { setNotificationsOpen((open) => !open); setUserMenuOpen(false); }}
              >
                <Bell size={20} />{avisos.length > 0 && <i />}
              </button>
              {notificationsOpen && <NotificationPopover notificaciones={avisos} onClose={() => setNotificationsOpen(false)} />}
            </div>
            <div className="topbar-popover-anchor">
              <button
                className="user-menu-button"
                type="button"
                aria-expanded={userMenuOpen}
                onClick={() => { setUserMenuOpen((open) => !open); setNotificationsOpen(false); }}
              >
                <span className="avatar">{iniciales}</span><span className="user-copy"><strong>{cliente?.nombre ?? "Mi cuenta"}</strong><small>Mi cuenta</small></span>
              </button>
              {userMenuOpen && (
                <div className="user-dropdown">
                  <Link to="/cliente/perfil" onClick={() => setUserMenuOpen(false)}><Settings size={16} /> Mi perfil</Link>
                  <Link to="/cliente/perfil/responsables" onClick={() => setUserMenuOpen(false)}><Heart size={16} /> Responsables extra</Link>
                  <button type="button" onClick={() => { setUserMenuOpen(false); cerrarSesion(); navigate("/login", { replace: true }); }}><Settings size={16} /> Cerrar sesión</button>
                </div>
              )}
            </div>
          </div>
        </header>
        <div className="page-content" key={location.pathname}><CargaVista clave={location.pathname}><Outlet /></CargaVista></div>
      </main>
    </div>
  );
}
