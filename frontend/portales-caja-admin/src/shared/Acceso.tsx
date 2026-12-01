import { useNavigate } from 'react-router-dom'
import { PawPrint, ShieldCheck, Wallet } from 'lucide-react'

const roles = [
  { to: '/admin/inicio', titulo: 'Administrador', desc: 'Usuarios, catálogos, inventario, monitor de citas y auditoría.', icon: ShieldCheck },
  { to: '/caja/inicio', titulo: 'Cajero / Recepcionista', desc: 'Sala de espera, agenda, caja y punto de venta.', icon: Wallet },
]

/** Pantalla provisional para elegir rol durante el desarrollo. Se reemplazará por el login real (JWT + rol). */
export default function Acceso() {
  const navigate = useNavigate()
  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-900 p-6">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-2 text-brand-700"><PawPrint /><h1 className="text-xl font-bold">VetClínica · Acceso de demostración</h1></div>
        <p className="mb-6 text-sm text-slate-500">Elige el portal que quieres revisar. Más adelante esta pantalla será el inicio de sesión real y el rol de la cuenta decidirá a dónde entrar.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {roles.map(({ to, titulo, desc, icon: Icon }) => (
            <button key={to} onClick={() => navigate(to)} className="rounded-xl border border-slate-200 p-5 text-left transition hover:border-brand-500 hover:bg-brand-50">
              <Icon className="mb-3 text-brand-600" /><b className="block">{titulo}</b><span className="text-sm text-slate-500">{desc}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
