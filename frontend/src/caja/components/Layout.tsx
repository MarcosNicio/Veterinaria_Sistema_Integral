import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Bell, BookOpen, CalendarDays, ClipboardList, Home, LogOut, Menu, PawPrint, Plus, Receipt, ShoppingCart, User, Users, Wallet, X } from 'lucide-react'
import { useStore } from '../store'
import { useAuth } from '../../shared/auth'
import { AgendarProvider, useAgendar } from './AgendarContext'
import { fechaHora } from '../../shared/ui'

const nav = [
  { to: '/caja/inicio', label: 'Inicio', icon: Home },
  { to: '/caja/recepcion', label: 'Recepción y Agenda', icon: CalendarDays },
  { to: '/caja/ordenes', label: 'Caja y Cobros', icon: Wallet },
  { to: '/caja/historial', label: 'Historial de pagos', icon: Receipt },
  { to: '/caja/clientes', label: 'Clientes y Mascotas', icon: Users },
  { to: '/caja/catalogo', label: 'Catálogo y Precios', icon: BookOpen },
]

function Topbar({ onMenu }: { onMenu: () => void }) {
  const navigate = useNavigate()
  const agendar = useAgendar()
  const { notificaciones, marcarLeida, marcarTodasLeidas, usuario: usuarioActual } = useStore()
  const { cerrarSesion } = useAuth()
  const [campana, setCampana] = useState(false)
  const [menu, setMenu] = useState(false)
  const sinLeer = notificaciones.filter((n) => !n.leida).length

  return (
    <header className="relative z-30 flex h-14 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 sm:px-6">
      <button onClick={onMenu} aria-label="Abrir menú" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={20} /></button>
      <div className="flex flex-1 gap-2">
        <button onClick={() => agendar()} className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"><Plus size={16} /> <span className="hidden sm:inline">Nueva cita</span></button>
        <button onClick={() => navigate('/caja/venta-directa')} className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"><ShoppingCart size={16} /> <span className="hidden sm:inline">Venta de tienda</span></button>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative">
          <button onClick={() => { setCampana(!campana); setMenu(false) }} aria-label="Notificaciones" className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100">
            <Bell size={20} />
            {sinLeer > 0 && <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{sinLeer}</span>}
          </button>
          {campana && (
            <div className="absolute right-0 mt-2 w-96 max-w-[calc(100vw-1.5rem)] rounded-xl border border-slate-200 bg-white shadow-xl">
              <div className="flex items-center justify-between border-b px-4 py-2.5">
                <b className="text-sm">Notificaciones</b>
                <button onClick={marcarTodasLeidas} className="text-xs text-brand-600 hover:underline">Marcar todas como leídas</button>
              </div>
              <ul className="max-h-80 divide-y overflow-auto">
                {notificaciones.slice(0, 5).map((n) => (
                  <li key={n.id}>
                    <button onClick={() => marcarLeida(n.id)} className={`w-full px-4 py-3 text-left text-sm hover:bg-slate-50 ${n.leida ? 'text-slate-500' : 'bg-brand-50/50 font-medium'}`}>
                      {n.mensaje}<span className="mt-0.5 block text-xs font-normal text-slate-400">{fechaHora(n.fecha)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <button onClick={() => { setCampana(false); navigate('/caja/notificaciones') }} className="w-full border-t px-4 py-2.5 text-center text-sm font-medium text-brand-600 hover:bg-slate-50">Ver todas</button>
            </div>
          )}
        </div>
        <div className="relative">
          <button onClick={() => { setMenu(!menu); setCampana(false) }} className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-slate-100">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">{usuarioActual.nombre[0] ?? '?'}</span>
            <span className="text-left text-sm leading-tight"><b className="block">{usuarioActual.nombre}</b><span className="text-xs text-slate-500">Cajero / Recepcionista</span></span>
          </button>
          {menu && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
              <button onClick={() => { setMenu(false); navigate('/caja/perfil') }} className="flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-slate-50"><User size={16} /> Mi perfil y seguridad</button>
              <button onClick={() => { cerrarSesion() }} className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"><LogOut size={16} /> Cerrar sesión</button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default function Layout() {
  const { ordenes } = useStore()
  const pend = ordenes.filter((o) => o.estado === 'PENDIENTE_COBRO').length
  const { pathname } = useLocation()
  const [menu, setMenu] = useState(false)
  useEffect(() => setMenu(false), [pathname]) // al navegar, se cierra el menú en móvil
  return (
    <AgendarProvider>
      <div className="flex h-dvh">
        {menu && <div className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden" onClick={() => setMenu(false)} />}
        <aside className={`fixed inset-y-0 left-0 z-50 flex w-60 shrink-0 flex-col overflow-y-auto bg-brand-900 text-brand-100 transition-transform lg:static lg:z-auto lg:translate-x-0 ${menu ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex items-center gap-2 px-5 py-4 text-white"><PawPrint /><span className="font-bold">Petscop</span><button onClick={() => setMenu(false)} aria-label="Cerrar menú" className="ml-auto rounded p-1 hover:bg-white/10 lg:hidden"><X size={20} /></button></div>
          <nav className="flex-1 space-y-1 px-3 py-2">
            {nav.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className={({ isActive }) => `flex h-[41px] items-center gap-3 rounded-lg px-3 text-[12.5px] font-medium transition ${isActive ? 'bg-white/15 text-white' : 'hover:bg-white/10'}`}>
                <Icon size={20} /> <span className="flex-1">{label}</span>
                {to === '/caja/ordenes' && pend > 0 && <span className="rounded-full bg-amber-400 px-1.5 text-xs font-bold text-brand-900">{pend}</span>}
              </NavLink>
            ))}
          </nav>
          <p className="flex items-center gap-2 px-5 py-4 text-xs text-brand-200"><ClipboardList size={16} /> Portal de mostrador</p>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onMenu={() => setMenu(true)} />
          <main className="flex-1 overflow-auto p-4 sm:p-6"><Outlet /></main>
        </div>
      </div>
    </AgendarProvider>
  )
}
