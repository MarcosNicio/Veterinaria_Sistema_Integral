import { NavLink } from 'react-router-dom'

export default function PersonalTabs() {
  const cls = ({ isActive }: { isActive: boolean }) => `-mb-px border-b-2 px-4 py-2 text-sm font-medium ${isActive ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`
  return (
    <div className="mb-4 flex gap-1 border-b border-slate-200">
      <NavLink to="/admin/usuarios" className={cls}>Cuentas y accesos</NavLink>
      <NavLink to="/admin/personal/horarios" className={cls}>Turnos y disponibilidad</NavLink>
    </div>
  )
}
