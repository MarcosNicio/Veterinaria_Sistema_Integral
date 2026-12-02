import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Bell,
  Building2,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PawPrint,
  Settings,
  ShieldCheck,
  Tags,
  Users,
  X,
} from 'lucide-react'
import { useAdmin } from '../store'
import { ToastProvider } from '../../shared/toast'
import { useAuth } from '../../shared/auth'
import { CargaVista } from '../../shared/CargaVista'

const nav = [
  { to: '/admin/inicio', label: 'Inicio', icon: LayoutDashboard, match: ['/admin/inicio'] },
  { to: '/admin/usuarios', label: 'Usuarios y Personal', icon: Users, match: ['/admin/usuarios', '/admin/personal'] },
  { to: '/admin/servicios', label: 'Servicios y Tarifas', icon: Tags, match: ['/admin/servicios'] },
  { to: '/admin/inventario', label: 'Inventario (Kardex)', icon: Package, match: ['/admin/inventario'] },
  { to: '/admin/clinica', label: 'Configuración Clínica', icon: Building2, match: ['/admin/clinica'] },
  { to: '/admin/citas', label: 'Monitor Global de Citas', icon: CalendarRange, match: ['/admin/citas'] },
  { to: '/admin/auditoria', label: 'Auditoría Pagos y Notif.', icon: ShieldCheck, match: ['/admin/auditoria'] },
]

function Topbar({ onMenu }: { onMenu: () => void }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { usuario, cerrarSesion } = useAuth()
  const { productos, notifs } = useAdmin()
  const [campana, setCampana] = useState(false)
  const [menu, setMenu] = useState(false)
  const bajos = productos.filter((p) => p.activo && p.stockActual <= p.stockMinimo)
  const fallidas = notifs.filter((n) => n.estado === 'FALLIDA')
  const total = bajos.length + fallidas.length

  useEffect(() => {
    setCampana(false)
    setMenu(false)
  }, [pathname])

  const nombreMostrar = usuario?.personal?.nombre?.trim() || 'Administrador'
  const iniciales = usuario?.personal
    ? `${usuario.personal.nombre?.[0] ?? ''}${usuario.personal.apellidos?.[0] ?? ''}`.toUpperCase() || 'AD'
    : 'AD'

  return (
    <header className="relative z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[#edf0ec] bg-white/98 px-4 shadow-[0_1px_0_rgba(54,79,78,0.02)] sm:px-8 lg:h-[75px]">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenu}
          type="button"
          aria-label="Abrir menú"
          className="grid h-9 w-9 place-items-center rounded-lg text-[#66716b] transition hover:bg-[#f3f7f7] lg:hidden"
        >
          <Menu size={20} />
        </button>
        <div className="grid">
          <span className="text-[13px] font-bold text-[#31444d]">Veterinaria</span>
        </div>
      </div>

      <div className="flex items-center gap-3.5">
        <div className="relative">
          <button
            onClick={() => {
              setCampana((open) => !open)
              setMenu(false)
            }}
            type="button"
            aria-label={`Alertas${total ? `, ${total} activas` : ''}`}
            aria-expanded={campana}
            className="relative grid h-9 w-9 place-items-center rounded-full bg-[#f8fafb] text-[#66716b] transition hover:bg-[#edf4f4] hover:text-[#168f8a]"
          >
            <Bell size={20} />
            {total > 0 && (
              <i className="absolute right-[7px] top-[6px] h-[7px] w-[7px] rounded-full border-[1.5px] border-white bg-[#e68c65]" />
            )}
          </button>
          {campana && (
            <div className="absolute right-0 top-[47px] z-40 w-[340px] max-w-[calc(100vw-1.5rem)] rounded-xl border border-[#e9eeee] bg-white p-3 shadow-[0_16px_38px_rgba(38,60,69,0.16)]">
              <div className="mb-2 flex items-center justify-between border-b border-[#edf1f1] pb-2.5">
                <strong className="font-display text-[12px] font-bold text-[#30464e]">Alertas del sistema</strong>
                <span className="text-[11px] font-semibold text-[#168f8a]">{total} activas</span>
              </div>
              <div className="grid gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setCampana(false)
                    navigate('/admin/inventario?bajo=1')
                  }}
                  className="flex w-full items-start gap-2.5 rounded-lg p-2.5 text-left transition hover:bg-[#f5faf9]"
                >
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${bajos.length > 0 ? 'bg-[#e68c65]' : 'bg-[#b6c4c6]'}`} />
                  <span className="grid gap-0.5">
                    <strong className="text-[12px] font-semibold text-[#344a52]">
                      {bajos.length} producto(s) en o bajo stock mínimo
                    </strong>
                    <small className="text-[11px] text-[#819198]">Ver inventario con filtro “Bajo stock”</small>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCampana(false)
                    navigate('/admin/auditoria?tab=notif&estado=FALLIDA')
                  }}
                  className="flex w-full items-start gap-2.5 rounded-lg border-t border-[#f0f4f4] p-2.5 text-left transition hover:bg-[#f5faf9]"
                >
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${fallidas.length > 0 ? 'bg-[#e68c65]' : 'bg-[#b6c4c6]'}`} />
                  <span className="grid gap-0.5">
                    <strong className="text-[12px] font-semibold text-[#344a52]">
                      {fallidas.length} notificación(es) con envío fallido
                    </strong>
                    <small className="text-[11px] text-[#819198]">Ver monitor y reintentar</small>
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => {
              setMenu((open) => !open)
              setCampana(false)
            }}
            type="button"
            aria-expanded={menu}
            className="flex items-center gap-2.5 rounded-lg px-1.5 py-1 text-left transition hover:bg-[#f5f9f9]"
          >
            <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full bg-[#f4e3db] text-[12px] font-bold text-[#865f4a]">
              {iniciales}
            </span>
            <span className="hidden gap-0.5 sm:grid">
              <strong className="text-[12px] font-bold leading-tight text-[#344a52]">{nombreMostrar}</strong>
              <small className="text-[10.5px] leading-tight text-[#819198]">Cuenta administrativa</small>
            </span>
          </button>
          {menu && (
            <div className="absolute right-0 top-[49px] z-40 w-[205px] rounded-xl border border-[#e9eeee] bg-white p-1.5 shadow-[0_16px_38px_rgba(38,60,69,0.16)]">
              <button
                type="button"
                onClick={() => {
                  setMenu(false)
                  navigate('/admin/perfil')
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12px] text-[#59645d] transition hover:bg-[#f5f8f5]"
              >
                <Settings size={16} /> Mi perfil y seguridad
              </button>
              <button
                type="button"
                onClick={() => cerrarSesion()}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12px] text-[#59645d] transition hover:bg-[#f5f8f5]"
              >
                <LogOut size={16} /> Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default function AdminLayout() {
  const { pathname } = useLocation()
  const { passwordInicial } = useAdmin()
  const [menu, setMenu] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  useEffect(() => setMenu(false), [pathname]) // al navegar, se cierra el menú en móvil

  return (
    <ToastProvider>
      <div className="flex h-dvh bg-[#f3f7f8] text-[#2d414b]">
        {menu && <div className="fixed inset-0 z-40 bg-[#20342e]/35 lg:hidden" onClick={() => setMenu(false)} />}

        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-[250px] shrink-0 flex-col border-r border-[#e9eeee] bg-white pb-[18px] pt-6 transition-[width,transform] duration-200 lg:static lg:z-auto lg:translate-x-0 ${
            menu ? 'translate-x-0' : '-translate-x-full'
          } ${collapsed ? 'lg:w-[78px] lg:px-2.5 px-4' : 'px-4'}`}
        >
          <div
            className={`flex items-center justify-between gap-2 ${
              collapsed ? 'lg:flex-col lg:justify-center lg:gap-3' : ''
            }`}
          >
            <Link
              to="/admin/inicio"
              aria-label="Petscop, inicio administrativo"
              className={`flex items-center gap-2.5 font-display text-[18px] font-extrabold tracking-[-0.5px] text-[#242a28] ${
                collapsed ? 'lg:px-0 px-2.5' : 'px-2.5'
              }`}
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] bg-[#168f8a] text-white shadow-[0_5px_12px_rgba(22,143,138,0.18)]">
                <PawPrint size={20} strokeWidth={2.2} />
              </span>
              <span className={collapsed ? 'lg:hidden' : ''}>Petscop</span>
            </Link>

            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expandir barra lateral' : 'Contraer barra lateral'}
              title={collapsed ? 'Expandir barra lateral' : 'Contraer barra lateral'}
              className="hidden h-[30px] w-[30px] shrink-0 place-items-center rounded-lg border border-[#e8efed] bg-white text-[#647a7c] transition hover:bg-[#f0f9f7] hover:text-[#168d88] lg:grid"
            >
              {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>

            <button
              type="button"
              onClick={() => setMenu(false)}
              aria-label="Cerrar menú"
              className="grid h-8 w-8 place-items-center rounded-lg text-[#647a7c] hover:bg-[#f0f9f7] lg:hidden"
            >
              <X size={18} />
            </button>
          </div>

          <nav
            aria-label="Navegación administrativa"
            className={`mt-8 flex-1 space-y-1 overflow-y-auto ${collapsed ? 'lg:mt-7' : ''}`}
          >
            {nav.map(({ to, label, icon: Icon, match }) => {
              const activo = match.some((m) => pathname.startsWith(m))
              return (
                <Link
                  key={to}
                  to={to}
                  title={collapsed ? label : undefined}
                  className={`flex h-[41px] items-center gap-3 rounded-lg text-[12.5px] transition ${
                    collapsed ? 'lg:justify-center lg:px-0 px-3' : 'px-3'
                  } ${
                    activo
                      ? 'bg-[#eaf7f5] font-bold text-[#168f8a] shadow-[inset_3px_0_0_#20a49d]'
                      : 'font-medium text-[#6d7d84] hover:bg-[#f6f8f5] hover:text-[#168f8a]'
                  }`}
                >
                  <Icon size={20} strokeWidth={1.8} className="shrink-0" />
                  <span className={`truncate ${collapsed ? 'lg:hidden' : ''}`}>{label}</span>
                </Link>
              )
            })}
          </nav>

          <div className={`mt-auto pt-3 ${collapsed ? 'lg:hidden' : ''}`}>
            <div className="mx-0.5 flex gap-2.5 rounded-[11px] border border-[#edf0ec] bg-white px-2.5 py-[11px]">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[9px] bg-[#eff6f0] text-[#168f8a]">
                <ShieldCheck size={16} />
              </span>
              <div className="flex flex-col gap-1">
                <strong className="text-[11px] font-bold text-[#344a52]">Portal administrativo</strong>
                <span className="text-[10px] leading-[1.4] text-[#89928d]">Control operativo y clínico.</span>
                <Link to="/admin/clinica" className="mt-0.5 text-[10px] font-bold text-[#168f8a] hover:underline">
                  Configurar clínica
                </Link>
              </div>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onMenu={() => setMenu(true)} />
          {passwordInicial && !pathname.startsWith('/admin/perfil') && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800 sm:px-6">
              <span className="flex items-center gap-2">
                <AlertTriangle size={16} /> Sigues usando la contraseña inicial de desarrollo (<code>Admin123!</code>). Cámbiala antes de operar en producción.
              </span>
              <Link to="/admin/perfil" className="font-semibold underline">Cambiar ahora</Link>
            </div>
          )}
          <main className="flex-1 overflow-auto p-4 sm:p-6">
            <CargaVista clave={pathname}>
              <Outlet />
            </CargaVista>
          </main>
        </div>
      </div>
    </ToastProvider>
  )
}
