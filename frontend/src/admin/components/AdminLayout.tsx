import { useEffect, useMemo, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AlertTriangle, BarChart3, Bell, Building2, CalendarRange, Home, LogOut, Menu, Package, PawPrint, Search, X, ShieldCheck, Tags, User, Users } from 'lucide-react'
import { useAdmin } from '../store'
import { ToastProvider } from '../../shared/toast'
import { useAuth } from '../../shared/auth'
import { CargaVista } from '../../shared/CargaVista'

const nav = [
  { to: '/admin/inicio', label: 'Inicio', icon: Home, match: ['/admin/inicio'] },
  { to: '/admin/usuarios', label: 'Usuarios y Personal', icon: Users, match: ['/admin/usuarios', '/admin/personal'] },
  { to: '/admin/servicios', label: 'Servicios y Tarifas', icon: Tags, match: ['/admin/servicios'] },
  { to: '/admin/inventario', label: 'Inventario (Kardex)', icon: Package, match: ['/admin/inventario'] },
  { to: '/admin/clinica', label: 'Configuración Clínica', icon: Building2, match: ['/admin/clinica'] },
  { to: '/admin/citas', label: 'Monitor Global de Citas', icon: CalendarRange, match: ['/admin/citas'] },
  { to: '/admin/auditoria', label: 'Auditoría Pagos y Notif.', icon: ShieldCheck, match: ['/admin/auditoria'] },
  { to: '/admin/reportes', label: 'Reportes y Analítica', icon: BarChart3, match: ['/admin/reportes'] },
]

function BuscadorGlobal() {
  const { usuarios, productos, servicios, citas, ordenes } = useAdmin()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)

  const resultados = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (t.length < 2) return []
    const out: { grupo: string; texto: string; sub: string; to: string }[] = []
    usuarios.filter((u) => `${u.nombre} ${u.apellidos} ${u.correo}`.toLowerCase().includes(t)).slice(0, 3).forEach((u) => out.push({ grupo: 'Usuarios', texto: `${u.nombre} ${u.apellidos}`, sub: `${u.correo} · ${u.rol}`, to: `/admin/usuarios?q=${encodeURIComponent(u.correo)}` }))
    productos.filter((p) => `${p.sku} ${p.nombre}`.toLowerCase().includes(t)).slice(0, 3).forEach((p) => out.push({ grupo: 'Productos', texto: p.nombre, sub: p.sku, to: `/admin/inventario?q=${encodeURIComponent(p.sku)}` }))
    servicios.filter((s) => s.nombre.toLowerCase().includes(t)).slice(0, 3).forEach((s) => out.push({ grupo: 'Servicios', texto: s.nombre, sub: `${s.duracion} min`, to: `/admin/servicios?q=${encodeURIComponent(s.nombre)}` }))
    citas.filter((c) => `#${c.id} ${c.cliente} ${c.mascota}`.toLowerCase().includes(t)).slice(0, 3).forEach((c) => out.push({ grupo: 'Citas', texto: `#${c.id} · ${c.mascota}`, sub: c.cliente, to: `/admin/citas?q=${encodeURIComponent(c.mascota)}` }))
    ordenes.filter((o) => (o.folio ?? '').toLowerCase().includes(t)).slice(0, 3).forEach((o) => out.push({ grupo: 'Recibos', texto: o.folio!, sub: o.cliente, to: `/admin/auditoria?q=${encodeURIComponent(o.folio!)}` }))
    return out
  }, [q, usuarios, productos, servicios, citas, ordenes])

  return (
    <div className="relative w-full max-w-md">
      <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
      <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} placeholder="Buscar usuarios, SKU, servicios, citas o folios…" className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:bg-white" />
      {open && q.trim().length >= 2 && (
        <div className="absolute left-0 right-0 mt-2 max-h-80 overflow-auto rounded-xl border border-slate-200 bg-white shadow-xl">
          {resultados.length === 0 ? <p className="p-4 text-sm text-slate-400">Sin resultados.</p> : resultados.map((r, i) => (
            <button key={i} onMouseDown={() => { navigate(r.to); setQ(''); setOpen(false) }} className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left text-sm hover:bg-slate-50">
              <span><b>{r.texto}</b><span className="block text-xs text-slate-500">{r.sub}</span></span>
              <span className="rounded bg-slate-100 px-1.5 text-[10px] text-slate-500">{r.grupo}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Topbar({ onMenu }: { onMenu: () => void }) {
  const navigate = useNavigate()
  const { cerrarSesion } = useAuth()
  const { productos, notifs } = useAdmin()
  const [campana, setCampana] = useState(false)
  const [menu, setMenu] = useState(false)
  const bajos = productos.filter((p) => p.activo && p.stockActual <= p.stockMinimo)
  const fallidas = notifs.filter((n) => n.estado === 'FALLIDA')
  const total = bajos.length + fallidas.length

  return (
    <header className="relative z-30 flex h-14 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 sm:gap-4 sm:px-6">
      <button onClick={onMenu} aria-label="Abrir menú" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={20} /></button>
      <BuscadorGlobal />
      <div className="flex items-center gap-3">
        <div className="relative">
          <button onClick={() => { setCampana(!campana); setMenu(false) }} aria-label="Alertas" className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100">
            <Bell size={20} />
            {total > 0 && <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{total}</span>}
          </button>
          {campana && (
            <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-xl border border-slate-200 bg-white shadow-xl">
              <p className="border-b px-4 py-2.5 text-sm font-semibold">Alertas del sistema</p>
              <button onClick={() => { setCampana(false); navigate('/admin/inventario?bajo=1') }} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-slate-50">
                <AlertTriangle size={20} className="text-amber-500" />
                <span><b>{bajos.length}</b> producto(s) en o bajo el stock mínimo<span className="block text-xs text-slate-500">Ver inventario con filtro “Bajo stock”</span></span>
              </button>
              <button onClick={() => { setCampana(false); navigate('/admin/auditoria?tab=notif&estado=FALLIDA') }} className="flex w-full items-center gap-3 border-t px-4 py-3 text-left text-sm hover:bg-slate-50">
                <Bell size={20} className="text-red-500" />
                <span><b>{fallidas.length}</b> notificación(es) con envío fallido<span className="block text-xs text-slate-500">Ver monitor y reintentar</span></span>
              </button>
            </div>
          )}
        </div>
        <div className="relative">
          <button onClick={() => { setMenu(!menu); setCampana(false) }} className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-slate-100">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">A</span>
            <span className="text-left text-sm leading-tight"><b className="block">Administrador</b><span className="text-xs text-slate-500">admin@veterinaria.com</span></span>
          </button>
          {menu && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
              <button onClick={() => { setMenu(false); navigate('/admin/perfil') }} className="flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-slate-50"><User size={16} /> Mi perfil y seguridad</button>
              <button onClick={() => { cerrarSesion() }} className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"><LogOut size={16} /> Cerrar sesión</button>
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
  useEffect(() => setMenu(false), [pathname]) // al navegar, se cierra el menú en móvil
  return (
    <ToastProvider>
      <div className="flex h-dvh">
        {menu && <div className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden" onClick={() => setMenu(false)} />}
        <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col overflow-y-auto bg-slate-900 text-slate-300 transition-transform lg:static lg:z-auto lg:translate-x-0 ${menu ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex items-center gap-2 px-5 py-4 text-white"><PawPrint /><span className="font-bold">VetClínica</span><span className="ml-auto rounded bg-brand-600 px-1.5 text-[10px] font-semibold uppercase">Admin</span><button onClick={() => setMenu(false)} aria-label="Cerrar menú" className="rounded p-1 hover:bg-white/10 lg:hidden"><X size={20} /></button></div>
          <nav className="flex-1 space-y-1 px-3 py-2">
            {nav.map(({ to, label, icon: Icon, match }) => {
              const activo = match.some((m) => pathname.startsWith(m))
              return (
                <Link key={to} to={to} className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${activo ? 'bg-white/15 text-white' : 'hover:bg-white/10'}`}>
                  <Icon size={20} /><span className="flex-1">{label}</span>
                  
                </Link>
              )
            })}
          </nav>
          <p className="px-5 py-4 text-xs text-slate-500">Portal administrativo</p>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onMenu={() => setMenu(true)} />
          {passwordInicial && !pathname.startsWith('/admin/perfil') && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800 sm:px-6">
              <span className="flex items-center gap-2"><AlertTriangle size={16} /> Sigues usando la contraseña inicial de desarrollo (<code>Admin123!</code>). Cámbiala antes de operar en producción.</span>
              <Link to="/admin/perfil" className="font-semibold underline">Cambiar ahora</Link>
            </div>
          )}
          <main className="flex-1 overflow-auto p-4 sm:p-6"><CargaVista clave={pathname}><Outlet /></CargaVista></main>
        </div>
      </div>
    </ToastProvider>
  )
}
