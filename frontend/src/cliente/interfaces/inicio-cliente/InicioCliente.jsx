import { CalendarDays, CreditCard, MapPin, PawPrint, Syringe } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../../api/client.js";
import { useApi } from "../../api/useApi.js";
import { ESTADOS_CITA_ACTIVOS, fechaCorta, fechaHora, horaCorta, hoyISO, moneda } from "../../api/format.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { PageHeader, StatusBadge } from "../../components/InterfazUI.jsx";

export default function InicioCliente() {
  const { usuario } = useAuth();
  const cliente = usuario.cliente;
  const { datos, cargando, error } = useApi(async () => {
    const [mascotas, citas, resumen, vacunas] = await Promise.all([
      api(`/api/mascotas/cliente/${cliente.idCliente}`),
      api("/api/recepcion/mis-citas", { query: { desde: hoyISO() } }),
      api("/api/caja/mis-ordenes/resumen"),
      api("/api/expediente/mis-proximas-vacunas"),
    ]);
    return { mascotas, citas, resumen, vacunas };
  }, [cliente.idCliente]);

  if (cargando) return <p className="demo-notice" role="status">Cargando tu resumen…</p>;
  if (error) return <p className="demo-notice" role="alert">{error.message}</p>;

  const { mascotas, resumen, vacunas } = datos;
  const upcomingAppointments = datos.citas
    .filter((c) => ESTADOS_CITA_ACTIVOS.includes(c.estado))
    .sort((a, b) => a.fechaHoraInicio.localeCompare(b.fechaHoraInicio));
  const nextAppointment = upcomingAppointments[0];
  const vacunasPorRevisar = vacunas.filter((v) => v.estado === "PROXIMA" || v.estado === "VENCIDA");

  return (
    <>
      <PageHeader
        title={`¡Hola, ${cliente.nombre}! ✦`}
        description="Aquí tienes un resumen de la salud y próximas actividades de tus mascotas."
      />

      <section className="hero-banner">
        <div className="hero-copy">
          <p className="hero-eyebrow">EL CUIDADO QUE MERECEN</p>
          <h2>Todo para su bienestar,<br />en un solo lugar.</h2>
          <p>Revisa sus citas, vacunas y expediente cuando lo necesites.</p>
        </div>
        <div className="hero-next">
          <span className="hero-paw"><PawPrint size={17} /></span>
          <span className="hero-next-copy">
            <small>PRÓXIMA CITA</small><strong>{nextAppointment ? fechaHora(nextAppointment.fechaHoraInicio) : "Sin citas programadas"}</strong>
            {nextAppointment && <span>{nextAppointment.nombreMascota} · {nextAppointment.nombreServicio}</span>}
          </span>
          <Link to="/cliente/citas">Ver mis citas <span aria-hidden="true">→</span></Link>
        </div>
      </section>

      <section className="stats-grid" aria-label="Resumen de la cuenta">
        <article className="stat-card"><div className="stat-top"><span className="stat-icon mint"><CalendarDays size={18} /></span></div><p className="stat-label">Citas próximas</p><strong className="stat-value">{upcomingAppointments.length}</strong><span className="stat-foot">programadas</span></article>
        <article className="stat-card"><div className="stat-top"><span className="stat-icon peach"><MapPin size={18} /></span></div><p className="stat-label">Mascotas</p><strong className="stat-value">{mascotas.length}</strong><span className="stat-foot">activas a tu cuidado</span></article>
        <article className="stat-card"><div className="stat-top"><span className="stat-icon amber"><Syringe size={18} /></span></div><p className="stat-label">Vacunas por revisar</p><strong className="stat-value">{vacunasPorRevisar.length}</strong><span className="stat-foot">próxima dosis</span></article>
        <article className="stat-card"><div className="stat-top"><span className="stat-icon lilac"><CreditCard size={18} /></span></div><p className="stat-label">Pagos pendientes</p><strong className="stat-value">{moneda(resumen.saldoPendienteTotal)}</strong><span className="stat-foot">{resumen.ordenesPendientes} {resumen.ordenesPendientes === 1 ? "orden pendiente" : "órdenes pendientes"}</span></article>
      </section>

      <section className="pets-section">
        <div className="section-title-row">
          <div><h2>Próximas vacunas</h2><p>Vacunas y desparasitaciones por aplicar a tus mascotas.</p></div>
          <Link className="text-link" to="/cliente/recetas-y-carnet">Ver carnet <span aria-hidden="true">→</span></Link>
        </div>
        {vacunas.length === 0 ? (
          <p className="page-description">No hay dosis próximas registradas.</p>
        ) : (
          <div className="pets-dashboard-grid">
            {vacunas.slice(0, 4).map((v) => (
              <article className="vaccine-card" key={v.idCarnet}>
                <div className="vaccine-heading">
                  <span className="vaccine-alert"><Syringe size={20} /></span>
                  <span><strong>{v.nombreMascota}</strong><small>{v.tipo === "VACUNA" ? "Vacuna" : "Desparasitación"}</small></span>
                </div>
                <div className="vaccine-detail">
                  <strong>{v.nombreBiologico}</strong>
                  <span>Próxima dosis · {fechaCorta(v.fechaProximaDosis)}</span>
                  <StatusBadge status={v.estado} />
                  <Link to={v.estado === "AL_DIA" ? `/cliente/mascotas/${v.idMascota}/carnet` : "/cliente/citas/nueva"}>
                    {v.estado === "AL_DIA" ? "Ver carnet" : "Agendar cita"} <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="appointments-panel">
        <div className="section-title-row">
          <div><h2>Próximas citas</h2><p>Mantente al día con sus visitas a la clínica.</p></div>
          <Link className="text-link" to="/cliente/citas">Ver todas las citas <span aria-hidden="true">→</span></Link>
        </div>
        {upcomingAppointments.length === 0 && <p className="page-description">No tienes citas próximas. <Link to="/cliente/citas/nueva">Agenda una cita</Link>.</p>}
        {upcomingAppointments.slice(0, 2).map((appointment) => (
          <Link className="appointment-row dashboard-appointment-row" key={appointment.idCita} to={`/cliente/citas/${appointment.idCita}`}>
            <div className="appointment-day"><strong>{new Date(appointment.fechaHoraInicio).toLocaleDateString("es-MX", { month: "short" }).replace(".", "").toUpperCase()}</strong><span>{new Date(appointment.fechaHoraInicio).getDate()}</span></div>
            <div className="appointment-row-detail"><strong>{appointment.nombreServicio}</strong><span>{appointment.nombreMascota} · {appointment.nombreVeterinario}</span></div>
            <div className="appointment-row-time"><strong>{horaCorta(appointment.fechaHoraInicio)}</strong><span><MapPin size={12} /> {appointment.nombreConsultorio ?? "Por asignar"}</span></div>
            <StatusBadge status={appointment.estado} />
          </Link>
        ))}
      </section>
    </>
  );
}
