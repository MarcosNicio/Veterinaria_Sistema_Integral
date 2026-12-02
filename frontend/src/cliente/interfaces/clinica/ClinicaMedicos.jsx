import { useState } from "react";
import { CalendarDays, Clock3, ShieldCheck, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../../api/client.js";
import { useApi } from "../../api/useApi.js";
import HorariosClinica from "../../components/HorariosClinica.jsx";
import { PageHeader, Paginador, Panel } from "../../components/InterfazUI.jsx";
import "./clinica.css";

export default function ClinicaMedicos() {
  const { datos, cargando, error } = useApi(() => api("/api/personal/veterinarios"), []);
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
  const lista = datos ?? [];
  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(lista.length / porPagina)));
  const visibles = lista.slice((paginaActual - 1) * porPagina, paginaActual * porPagina);
  return (
    <div className="interface-page">
      <PageHeader title="Clínica y Médicos" description="Conoce al equipo veterinario y encuentra atención para tu mascota." />
      <nav className="module-tabs"><Link className="module-tab-active" to="/cliente/clinica">Médicos veterinarios</Link><Link to="/cliente/clinica/servicios">Servicios y tarifas</Link></nav>
      {cargando && <p className="demo-notice" role="status">Cargando…</p>}
      {error && <p className="demo-notice" role="alert">{error.message}</p>}
      {datos?.length === 0 && <div className="empty-state">Aún no hay médicos registrados.</div>}
      <div className="doctor-grid">
        {visibles.map((doctor) => (
          <Panel className="doctor-card" key={doctor.idPersonal}>
            <div className="doctor-card-heading"><span className="doctor-avatar">{doctor.iniciales}</span><div><h2>{doctor.nombreCompleto}</h2><p>{doctor.especialidadEspecies ?? "Medicina veterinaria general"}</p></div></div>
            {doctor.disponibleParaCitas && <span className="doctor-available"><i /> DISPONIBLE PARA CITAS</span>}
            <div className="doctor-facts">
              <span><ShieldCheck size={16} /> Cédula profesional: {doctor.cedulaProfesional ?? "—"}</span>
              <span><Clock3 size={16} /> {doctor.resumenHorario}</span>
              <span><Stethoscope size={16} /> Atención en clínica</span>
            </div>
            {doctor.disponibleParaCitas
              ? <Link className="primary-button" to={`/cliente/citas/nueva?veterinarioId=${doctor.idPersonal}`}><CalendarDays size={16} /> Agendar cita</Link>
              : <span className="muted-copy">Sin turnos asignados por ahora.</span>}
          </Panel>
        ))}
      </div>
      {lista.length > 0 && <Paginador onPagina={setPagina} onPorPagina={(n) => { setPorPagina(n); setPagina(1); }} pagina={paginaActual} porPagina={porPagina} total={lista.length} />}
      <HorariosClinica />
    </div>
  );
}
