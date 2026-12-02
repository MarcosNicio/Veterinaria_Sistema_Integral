import { useState } from "react";
import {
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  LayoutDashboard,
  LogOut,
  Menu,
  PawPrint,
  Settings,
} from "lucide-react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { CargaVista } from "../../shared/CargaVista.tsx";
import { useVeterinarioData } from "../contexts/VeterinarioDataContext.jsx";
import { useAuth } from "../auth/AuthContext.jsx";

const navigation = [
  { label: "Mi jornada", to: "/veterinario/inicio", icon: LayoutDashboard, end: true },
  { label: "Mi agenda", to: "/veterinario/agenda", icon: CalendarDays },
  { label: "Pacientes (EHR)", to: "/veterinario/pacientes", icon: PawPrint },
  { label: "Mi disponibilidad", to: "/veterinario/disponibilidad", icon: Clock3 },
];

export default function VeterinarioLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { notifications, profile, schedule, markNotificationsRead } = useVeterinarioData();
  const { cerrarSesion } = useAuth();
  const hoy = schedule.find((d) => d.dia === new Date().toLocaleDateString("es-MX", { weekday: "long" }).replace(/^./, (c) => c.toUpperCase()));
  const location = useLocation();
  const navigate = useNavigate();
  const unread = notifications.filter((item) => !item.leida).length;

  return (
    <div className="app-shell veterinarian-shell">
      <aside className={`sidebar veterinarian-sidebar ${mobileNavOpen ? "sidebar-open" : ""} ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
        <div className="sidebar-header">
          <Link className="brand" to="/veterinario/inicio" aria-label="Veterinaria, mi jornada">
            <span className="brand-mark"><PawPrint size={20} strokeWidth={2.2} /></span>
            <span>Veterinaria</span>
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
        <nav className="main-nav" aria-label="Navegación veterinaria">
          {navigation.map(({ label, to, icon: Icon, end, projected }) => (
            <NavLink
              className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""} ${projected ? "vet-nav-projected" : ""}`}
              end={end}
              key={to}
              onClick={() => setMobileNavOpen(false)}
              title={sidebarCollapsed ? `${label}${projected ? " · Fase 2" : ""}` : undefined}
              to={to}
            >
              <Icon size={20} strokeWidth={1.8} /><span>{label}</span>
              {projected && !sidebarCollapsed && <small>Fase 2</small>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card veterinarian-help-card">
            <span className="help-icon"><Clock3 size={16} /></span>
            <div><strong>Turno de hoy</strong><span>{hoy?.horario ?? "Sin turno hoy"}</span><Link to="/veterinario/disponibilidad">Ver disponibilidad</Link></div>
          </div>
        </div>
      </aside>

      <main className={`main-area veterinarian-main-area ${sidebarCollapsed ? "main-area-collapsed" : ""}`}>
        <header className="topbar veterinarian-topbar">
          <button className="icon-button mobile-menu-button" type="button" aria-label="Abrir menú" onClick={() => setMobileNavOpen((open) => !open)}>
            <Menu size={20} />
          </button>
          <div className="topbar-title"><span>Veterinaria</span></div>
          <div className="topbar-actions">
            <div className="topbar-popover-anchor">
              <button
                className="icon-button notification-button"
                type="button"
                aria-label={`Notificaciones${unread ? `, ${unread} sin leer` : ""}`}
                aria-expanded={notificationsOpen}
                onClick={() => {
                  setNotificationsOpen((open) => !open);
                  setUserMenuOpen(false);
                }}
              >
                <Bell size={20} />
                {unread > 0 && <i />}
              </button>
              {notificationsOpen && (
                <div className="notification-popover vet-notification-popover">
                  <div className="notification-popover-heading"><strong>Notificaciones</strong><span>{unread} nuevas</span></div>
                  {notifications.slice(0, 3).map((notification) => (
                    <Link
                      className="notification-popover-item"
                      key={notification.id}
                      onClick={() => {
                        markNotificationsRead();
                        setNotificationsOpen(false);
                        if (notification.citaId) navigate(`/veterinario/citas/${notification.citaId}`);
                      }}
                      to={notification.citaId ? `/veterinario/citas/${notification.citaId}` : "/veterinario/notificaciones"}
                    >
                      <span className={`notification-dot ${notification.leida ? "vet-read-dot" : ""}`} />
                      <span><strong>{notification.titulo}</strong><small>{notification.mensaje}</small><small>{notification.fecha}</small></span>
                    </Link>
                  ))}
                  <Link className="notification-popover-all" onClick={() => { markNotificationsRead(); setNotificationsOpen(false); }} to="/veterinario/notificaciones">Ver todas las notificaciones</Link>
                </div>
              )}
            </div>
            <div className="topbar-popover-anchor">
              <button
                className="user-menu-button"
                type="button"
                aria-expanded={userMenuOpen}
                onClick={() => {
                  setUserMenuOpen((open) => !open);
                  setNotificationsOpen(false);
                }}
              >
                <span className="avatar">{profile.iniciales}</span>
                <span className="user-copy"><strong>{profile.displayName}</strong><small>Cuenta profesional</small></span>
              </button>
              {userMenuOpen && (
                <div className="user-dropdown">
                  <Link to="/veterinario/perfil" onClick={() => setUserMenuOpen(false)}><Settings size={16} /> Mi perfil profesional</Link>
                  <button type="button" onClick={() => { cerrarSesion(); navigate("/login", { replace: true }); }}><LogOut size={16} /> Cerrar sesión</button>
                </div>
              )}
            </div>
          </div>
        </header>
        <div className="page-content veterinarian-page-content" key={location.pathname}>
          <CargaVista clave={location.pathname}><Outlet /></CargaVista>
        </div>
      </main>
    </div>
  );
}
