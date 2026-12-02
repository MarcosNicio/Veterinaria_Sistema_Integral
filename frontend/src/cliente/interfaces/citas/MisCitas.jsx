import { useMemo, useState } from "react";
import { CalendarDays, List, Plus, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../../api/client.js";
import { useApi } from "../../api/useApi.js";
import { ESTADOS_CITA_HISTORICOS, folio, horaCorta, moneda } from "../../api/format.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { Modal, PageHeader, Paginador, StatusBadge } from "../../components/InterfazUI.jsx";
import { DetalleCitaContenido } from "./DetalleCita.jsx";
import "./citas.css";

export default function MisCitas() {
  const { usuario } = useAuth();
  const { datos, cargando, error, recargar } = useApi(async () => {
    const [citasApi, mascotasApi] = await Promise.all([
      api("/api/recepcion/mis-citas"),
      api(`/api/mascotas/cliente/${usuario.cliente.idCliente}`, { query: { incluirInactivas: true } }),
    ]);
    return { citasApi, mascotasApi };
  }, [usuario.cliente.idCliente]);
  if (cargando) return <p className="demo-notice" role="status">Cargando tus citas…</p>;
  if (error) return <p className="demo-notice" role="alert">{error.message}</p>;
  return <ListaCitas citasApi={datos.citasApi} mascotas={datos.mascotasApi} onActualizar={recargar} />;
}

const HORAS_SEMANA = Array.from({ length: 12 }, (_, i) => 7 + i);
const DIAS_CORTOS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const claveFecha = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function lunesDe(fecha) {
  const lunes = new Date(fecha);
  lunes.setHours(12, 0, 0, 0);
  lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7));
  return lunes;
}

function ListaCitas({ citasApi, mascotas, onActualizar }) {
  // Adapta el DTO del backend (CitaRecepcionResponseDTO) a lo que pinta la vista
  const citas = useMemo(() => citasApi.map((c) => ({
    id: c.idCita,
    folio: folio("CIT", c.idCita),
    fecha: c.fechaHoraInicio.slice(0, 10),
    inicio: c.fechaHoraInicio,
    fin: c.fechaHoraFin,
    duracion: c.duracionMinutos,
    hora: horaCorta(c.fechaHoraInicio),
    servicio: c.nombreServicio,
    mascota: c.nombreMascota,
    mascotaId: c.idMascota,
    especie: c.especieMascota,
    veterinario: c.nombreVeterinario,
    consultorio: c.nombreConsultorio ?? "Por asignar",
    costo: moneda(c.costoEstimado),
    estado: c.estado,
  })), [citasApi]);
  const [tab, setTab] = useState("TODAS");
  const [view, setView] = useState("lista");
  const [petFilter, setPetFilter] = useState("TODAS");
  const [statusFilter, setStatusFilter] = useState("TODOS");
  const [search, setSearch] = useState("");
  const [monthFilter, setMonthFilter] = useState("TODOS");
  const [detalleId, setDetalleId] = useState(null); // cita abierta en el modal de detalle
  const [modoCalendario, setModoCalendario] = useState("MES");
  const [semanaBase, setSemanaBase] = useState(() => lunesDe(new Date()));
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
  const currentMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
  const monthOptions = [...new Set([currentMonth, monthFilter, ...citas.map((appointment) => appointment.fecha.slice(0, 7))])]
    .filter((month) => month !== "TODOS")
    .sort();

  const filtered = useMemo(() => citas
    .filter((appointment) => {
      const historical = ESTADOS_CITA_HISTORICOS.includes(appointment.estado);
      const matchesTab = tab === "TODAS" || (tab === "PROXIMAS" ? !historical : historical);
      const matchesPet = petFilter === "TODAS" || String(appointment.mascotaId) === petFilter;
      const matchesStatus = statusFilter === "TODOS" || appointment.estado === statusFilter;
      const matchesMonth = monthFilter === "TODOS" || appointment.fecha.startsWith(monthFilter);
      const query = search.trim().toLocaleLowerCase("es-MX");
      const matchesSearch = !query || [
        appointment.folio,
        appointment.servicio,
        appointment.mascota,
        appointment.veterinario,
        appointment.consultorio,
      ].join(" ").toLocaleLowerCase("es-MX").includes(query);
      return matchesTab && matchesPet && matchesStatus && matchesMonth && matchesSearch;
    })
    .sort((a, b) => {
      const aHistory = ESTADOS_CITA_HISTORICOS.includes(a.estado);
      const bHistory = ESTADOS_CITA_HISTORICOS.includes(b.estado);
      if (aHistory !== bHistory) return Number(aHistory) - Number(bHistory);
      return a.fecha.localeCompare(b.fecha);
    }), [monthFilter, petFilter, search, statusFilter, tab]);

  const paginasTotales = Math.max(1, Math.ceil(filtered.length / porPagina));
  const paginaActual = Math.min(pagina, paginasTotales);
  const visibles = filtered.slice((paginaActual - 1) * porPagina, paginaActual * porPagina);
  const diasSemana = Array.from({ length: 7 }, (_, i) => { const d = new Date(semanaBase); d.setDate(d.getDate() + i); return d; });
  const etiquetaSemana = `${diasSemana[0].toLocaleDateString("es-MX", { day: "numeric", month: "short" })} – ${diasSemana[6].toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" })}`;
  function cambiarSemana(delta) { setSemanaBase((actual) => { const d = new Date(actual); d.setDate(d.getDate() + 7 * delta); return d; }); }

  const calendarMonth = monthFilter === "TODOS" ? currentMonth : monthFilter;
  const [calendarYear, calendarMonthNumber] = calendarMonth.split("-").map(Number);
  const firstDayOffset = (new Date(calendarYear, calendarMonthNumber - 1, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(calendarYear, calendarMonthNumber, 0).getDate();
  const calendarCellCount = Math.ceil((firstDayOffset + daysInMonth) / 7) * 7;
  const calendarTitle = new Date(calendarYear, calendarMonthNumber - 1, 1)
    .toLocaleDateString("es-MX", { month: "long", year: "numeric" });

  function changeCalendarMonth(offset) {
    const nextMonth = new Date(calendarYear, calendarMonthNumber - 1 + offset, 1);
    setMonthFilter(`${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, "0")}`);
  }

  return (
    <div className="interface-page appointments-list-page">
      <PageHeader
        title="Mis citas"
        description="Consulta tus próximas visitas e historial clínico."
        action={<Link className="primary-button" to="/cliente/citas/nueva"><Plus size={16} /> Nueva cita</Link>}
      />
      <div className="appointments-toolbar">
        <div className="segmented-control appointment-view-switch" aria-label="Tipo de vista">
          <button className={view === "lista" ? "selected" : ""} type="button" onClick={() => setView("lista")}><List size={16} /> Vista Lista</button>
          <button className={view === "calendario" ? "selected" : ""} type="button" onClick={() => setView("calendario")}><CalendarDays size={16} /> Vista Calendario</button>
        </div>
        <label className="appointment-search"><Search size={16} /><input aria-label="Buscar citas" onChange={(event) => setSearch(event.target.value)} placeholder="Buscar citas..." value={search} /></label>
        <label className="appointment-filter-select"><span className="sr-only">Filtrar por mascota</span><select aria-label="Filtrar por mascota" onChange={(event) => setPetFilter(event.target.value)} value={petFilter}><option value="TODAS">Todas las mascotas</option>{mascotas.map((pet) => <option key={pet.idMascota} value={pet.idMascota}>{pet.nombre}</option>)}</select></label>
        <label className="appointment-filter-select"><span className="sr-only">Filtrar por estado</span><select aria-label="Filtrar por estado" onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
          <option value="TODOS">Todos los estados</option><option value="PENDIENTE">Pendiente</option><option value="EN_SALA_ESPERA">En sala de espera</option><option value="EN_ATENCION">En atención</option><option value="COMPLETADA">Completada</option><option value="CANCELADA">Cancelada</option><option value="NO_SHOW">No asistió</option>
        </select></label>
        <label className="appointment-filter-select appointment-month-select"><span className="sr-only">Mes de las citas</span><select aria-label="Mes de las citas" onChange={(event) => setMonthFilter(event.target.value)} value={monthFilter}>
          <option value="TODOS">Todos los meses</option>{monthOptions.map((month) => <option key={month} value={month}>{new Date(`${month}-01T12:00:00`).toLocaleDateString("es-MX", { month: "long", year: "numeric" })}</option>)}
        </select></label>
      </div>
      <nav className="appointment-status-tabs" aria-label="Filtrar citas por periodo">
        {[
          ["TODAS", "Todas"],
          ["PROXIMAS", "Próximas"],
          ["HISTORIAL", "Historial"],
        ].map(([value, label]) => (
          <button aria-pressed={tab === value} className={tab === value ? "active" : ""} key={value} onClick={() => setTab(value)} type="button">{label}</button>
        ))}
      </nav>
      {view === "lista" ? (
        <>
        <div className="appointment-list scroll-catalog">
          {visibles.map((appointment) => (
            <article className={`appointment-list-card status-row-${appointment.estado.toLowerCase()}`} key={appointment.id}>
              <div className="appointment-date-block">
                <span>{new Date(`${appointment.fecha}T12:00:00`).toLocaleDateString("es-MX", { month: "short" }).replace(".", "").toUpperCase()}</span>
                <strong>{new Date(`${appointment.fecha}T12:00:00`).getDate()}</strong>
              </div>
              <div className="appointment-summary">
                <h2>{appointment.servicio} · {appointment.duracion} min</h2>
                <p>{appointment.mascota} ({appointment.especie}) · {appointment.veterinario} · {appointment.consultorio}</p>
              </div>
              <div className="appointment-list-time">
                <strong>{horaCorta(appointment.inicio)} – {horaCorta(appointment.fin)}</strong>
                <span>Costo est. {appointment.costo}</span>
              </div>
              <div className="appointment-list-actions">
                <StatusBadge status={appointment.estado} />
                <button className="text-link" onClick={() => setDetalleId(appointment.id)} type="button">Ver detalle <span aria-hidden="true">→</span></button>
              </div>
            </article>
          ))}
          {filtered.length === 0 && <div className="empty-state">No hay citas que coincidan con los filtros seleccionados.</div>}
        </div>
        {filtered.length > 0 && <Paginador onPagina={setPagina} onPorPagina={(n) => { setPorPagina(n); setPagina(1); }} pagina={paginaActual} porPagina={porPagina} total={filtered.length} />}
        </>
      ) : (
        <section className="calendar-panel">
          <div className="calendar-heading">
            <button type="button" aria-label={modoCalendario === "MES" ? "Mes anterior" : "Semana anterior"} onClick={() => (modoCalendario === "MES" ? changeCalendarMonth(-1) : cambiarSemana(-1))}>‹</button>
            <strong>{modoCalendario === "MES" ? calendarTitle : etiquetaSemana}</strong>
            <button type="button" aria-label={modoCalendario === "MES" ? "Mes siguiente" : "Semana siguiente"} onClick={() => (modoCalendario === "MES" ? changeCalendarMonth(1) : cambiarSemana(1))}>›</button>
            <div className="segmented-control calendar-mode-switch" role="group" aria-label="Formato del calendario">
              <button className={modoCalendario === "MES" ? "selected" : ""} onClick={() => setModoCalendario("MES")} type="button">Mensual</button>
              <button className={modoCalendario === "SEMANA" ? "selected" : ""} onClick={() => setModoCalendario("SEMANA")} type="button">Semanal</button>
            </div>
          </div>
          {modoCalendario === "SEMANA" ? (
            <div className="vet-calendar-scroll">
              <div className="vet-calendar-grid" style={{ "--vet-day-count": 7 }}>
                <div className="vet-calendar-day" aria-hidden="true" />
                {diasSemana.map((d, i) => <div className={`vet-calendar-day ${claveFecha(d) === claveFecha(new Date()) ? "today" : ""}`} key={claveFecha(d)}>{DIAS_CORTOS[i]} · {d.getDate()}</div>)}
                {HORAS_SEMANA.flatMap((hora) => [
                  <div className="vet-calendar-hour" key={`h-${hora}`}>{String(hora).padStart(2, "0")}:00</div>,
                  ...diasSemana.map((d) => {
                    const clave = claveFecha(d);
                    const enCelda = filtered.filter((c) => c.fecha === clave && Number(c.inicio.slice(11, 13)) === hora);
                    return (
                      <div className="vet-calendar-cell" key={`${clave}-${hora}`}>
                        {enCelda.map((c) => <button className={`vet-calendar-event ${c.estado}`} key={c.id} onClick={() => setDetalleId(c.id)} type="button"><strong>{c.mascota} · {c.servicio}</strong><small>{c.hora}</small></button>)}
                      </div>
                    );
                  }),
                ])}
              </div>
            </div>
          ) : (<>
          <div className="calendar-grid calendar-weekdays">{["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day) => <span key={day}>{day}</span>)}</div>
          <div className="calendar-grid">{Array.from({ length: calendarCellCount }, (_, i) => {
            const day = i - firstDayOffset + 1;
            const date = new Date(calendarYear, calendarMonthNumber - 1, day);
            const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
            const delDia = filtered.filter((item) => item.fecha === dateKey);
            return <div className={`calendar-cell ${date.getMonth() !== calendarMonthNumber - 1 ? "muted-day" : ""}`} key={dateKey}><span>{date.getDate()}</span>{delDia.map((appointment) => <button className="calendar-event-button" key={appointment.id} onClick={() => setDetalleId(appointment.id)} type="button">{appointment.mascota} · {appointment.hora}</button>)}</div>;
          })}</div>
          </>)}
        </section>
      )}
      {detalleId && (
        <Modal onClose={() => setDetalleId(null)} title="Detalle de la cita" wide>
          <DetalleCitaContenido enModal id={detalleId} onCambio={onActualizar} onCerrar={() => { setDetalleId(null); onActualizar?.(); }} />
        </Modal>
      )}
    </div>
  );
}
