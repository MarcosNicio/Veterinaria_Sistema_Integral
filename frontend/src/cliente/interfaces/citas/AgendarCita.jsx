import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  Clock3,
  Info,
  MapPin,
  PawPrint,
  UserRound,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../../api/client.js";
import { useApi } from "../../api/useApi.js";
import { edadTexto, hoyISO, moneda, pesoTexto, textoError } from "../../api/format.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { PetAvatar, StatusBadge } from "../../components/InterfazUI.jsx";
import "./citas.css";

const appointmentSteps = ["Configurar cita", "Confirmar y notas"];
const hora12 = (hhmm) => new Date(`2000-01-01T${hhmm}:00`).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });

export default function AgendarCita() {
  const { usuario } = useAuth();
  const { datos, cargando, error } = useApi(async () => {
    const [mascotas, servicios, veterinarios] = await Promise.all([
      api(`/api/mascotas/cliente/${usuario.cliente.idCliente}`),
      api("/api/servicios"),
      api("/api/personal/veterinarios"),
    ]);
    return { mascotas, servicios, veterinarios };
  }, [usuario.cliente.idCliente]);

  if (cargando) return <p className="demo-notice" role="status">Cargando…</p>;
  if (error) return <p className="demo-notice" role="alert">{error.message}</p>;
  if (datos.mascotas.length === 0) {
    return (
      <div className="interface-page appointment-create-page">
        <section className="ui-panel wizard-confirmation">
          <span><PawPrint size={25} /></span>
          <h2>Aún no tienes mascotas registradas</h2>
          <p>Registra a tu primera mascota para poder agendar una cita.</p>
          <Link className="primary-button" to="/cliente/mascotas/nueva">Registrar mascota</Link>
        </section>
      </div>
    );
  }
  return <Asistente {...datos} />;
}

function Asistente({ mascotas, servicios, veterinarios }) {
  const [params] = useSearchParams();
  const [step, setStep] = useState(1);
  const [petId, setPetId] = useState(mascotas[0].idMascota);
  const [serviceId, setServiceId] = useState(() => {
    const pre = Number(params.get("servicioId"));
    return servicios.some((s) => s.idServicio === pre) ? pre : servicios[0]?.idServicio;
  });
  const [vetId, setVetId] = useState(() => {
    const pre = Number(params.get("veterinarioId"));
    return veterinarios.some((v) => v.idPersonal === pre) ? pre : veterinarios[0]?.idPersonal;
  });
  const [date, setDate] = useState(hoyISO());
  const [time, setTime] = useState(null);
  const [notes, setNotes] = useState("");
  const [creada, setCreada] = useState(null);
  const [errorEnvio, setErrorEnvio] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [disp, setDisp] = useState({ slots: [], motivo: "", cargando: false });
  const [precio, setPrecio] = useState(null);

  const pet = mascotas.find((item) => item.idMascota === Number(petId)) ?? mascotas[0];
  const service = servicios.find((item) => item.idServicio === Number(serviceId));
  const vet = veterinarios.find((item) => item.idPersonal === Number(vetId));

  // Horarios disponibles según veterinario, servicio y fecha
  useEffect(() => {
    if (!vetId || !serviceId || !date) return;
    let activo = true;
    setDisp({ slots: [], motivo: "", cargando: true });
    setTime(null);
    api("/api/agenda/disponibilidad", { query: { veterinarioId: vetId, servicioId: serviceId, fecha: date } })
      .then((d) => activo && setDisp({ slots: d.slots, motivo: d.motivoSinHorarios ?? "", cargando: false }))
      .catch((e) => activo && setDisp({ slots: [], motivo: e.message, cargando: false }));
    return () => { activo = false; };
  }, [vetId, serviceId, date]);

  // Costo estimado: tarifa por especie y peso; sin peso registrado se usa la tarifa base
  useEffect(() => {
    if (!service) return;
    if (pet.pesoActualKg == null) {
      setPrecio({ monto: service.precioBase, base: true });
      return;
    }
    let activo = true;
    api(`/api/servicios/${service.idServicio}/calcular-precio`, { query: { especie: pet.especie, pesoKg: pet.pesoActualKg } })
      .then((r) => activo && setPrecio({ monto: r.precioFinal, base: !r.tarifaAplicada, rango: r.rangoAplicado }))
      .catch(() => activo && setPrecio({ monto: service.precioBase, base: true }));
    return () => { activo = false; };
  }, [service, pet]);

  const appointmentDate = new Date(`${date}T12:00:00`);
  const weekday = appointmentDate.toLocaleDateString("es-MX", { weekday: "short" }).replace(".", "");
  const dateLabel = `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${appointmentDate.getDate()} de ${appointmentDate.toLocaleDateString("es-MX", { month: "long" })}, ${appointmentDate.getFullYear()}`;
  const slot = disp.slots.find((s) => s.horaInicio === time);
  const costo = precio ? moneda(precio.monto) : "—";

  async function confirmar() {
    setEnviando(true);
    setErrorEnvio("");
    try {
      const cita = await api("/api/citas", {
        method: "POST",
        body: {
          idMascota: pet.idMascota,
          idServicio: service.idServicio,
          idVeterinario: vet.idPersonal,
          fechaHoraInicio: `${date}T${slot.horaInicio}:00`,
          notas: notes.trim() || null,
        },
      });
      setCreada(cita);
    } catch (e) {
      setErrorEnvio(textoError(e));
    } finally {
      setEnviando(false);
    }
  }

  if (creada) {
    return (
      <div className="interface-page appointment-create-page">
        <section className="ui-panel wizard-confirmation">
          <span><Check size={25} /></span>
          <h2>Cita agendada</h2>
          <p>{creada.nombreServicio} para {creada.nombreMascota} con {creada.nombreVeterinario}.</p>
          <p>Consultorio: {creada.nombreConsultorio ?? "Por asignar en recepción"} · Costo estimado {moneda(creada.costoEstimado)}</p>
          <Link className="primary-button" to={`/cliente/citas/${creada.idCita}`}>Ver detalle de la cita</Link>
        </section>
      </div>
    );
  }

  return (
    <div className="interface-page appointment-create-page">
      <Link className="appointment-back-link" to="/cliente/citas"><ArrowLeft size={14} /> Volver a Mis citas</Link>
      <div className="appointment-page-heading">
        <h1>Agendar nueva cita</h1>
        <p>Revisa los detalles de tu visita y agrega notas opcionales antes de confirmar.</p>
      </div>

      <ol className="appointment-progress" aria-label="Progreso de la cita">
        {appointmentSteps.map((label, index) => {
          const number = index + 1;
          const complete = number < step;
          return (
            <li className={number <= step ? "active" : ""} key={label}>
              <span>{complete ? <Check size={14} /> : number}</span>
              <strong>{number}. {label}</strong>
              {index === 0 && <i aria-hidden="true" />}
            </li>
          );
        })}
      </ol>

      {step === 1 ? (
        <div className="appointment-config-layout">
          <section className="ui-panel appointment-config-panel">
            <div className="appointment-section-heading">
              <h2>Configura tu cita</h2>
              <span>Paso 1 de 2</span>
            </div>
            <label className="appointment-config-field">
              <span>Mascota</span>
              <select value={pet.idMascota} onChange={(event) => setPetId(Number(event.target.value))}>
                {mascotas.map((item) => <option key={item.idMascota} value={item.idMascota}>{item.nombre} · {item.especie} · {edadTexto(item.fechaNacimiento)}</option>)}
              </select>
            </label>
            <label className="appointment-config-field">
              <span>Servicio</span>
              <select value={serviceId} onChange={(event) => setServiceId(Number(event.target.value))}>
                {servicios.map((item) => <option key={item.idServicio} value={item.idServicio}>{item.nombre} · {item.duracionMinutos} min · {moneda(item.precioBase)}</option>)}
              </select>
            </label>
            <label className="appointment-config-field">
              <span>Veterinario</span>
              <select value={vetId} onChange={(event) => setVetId(Number(event.target.value))}>
                {veterinarios.map((item) => <option key={item.idPersonal} value={item.idPersonal}>{item.nombreCompleto} · {item.especialidadEspecies ?? "Medicina veterinaria general"}</option>)}
              </select>
            </label>
            <label className="appointment-config-field">
              <span>Fecha</span>
              <input min={hoyISO()} onChange={(event) => setDate(event.target.value)} required type="date" value={date} />
            </label>
            <fieldset className="appointment-time-picker">
              <legend>Horario disponible</legend>
              {disp.cargando && <p>Consultando horarios…</p>}
              {!disp.cargando && disp.slots.length === 0 && <p className="page-description">{disp.motivo || "No hay horarios disponibles para esta fecha."}</p>}
              <div>{disp.slots.map((s) => (
                <button className={time === s.horaInicio ? "selected" : ""} key={s.horaInicio} onClick={() => setTime(s.horaInicio)} type="button">{hora12(s.horaInicio)}</button>
              ))}</div>
            </fieldset>
            <button className="primary-button appointment-config-continue" disabled={!slot || !service || !vet} onClick={() => setStep(2)} type="button">
              Revisar cita <ArrowRight size={15} />
            </button>
          </section>
          <aside className="ui-panel appointment-config-summary">
            <span className="section-kicker">RESUMEN</span>
            <PetAvatar pet={pet} />
            <h2>{pet.nombre}</h2>
            <p>{service?.nombre} · {service?.duracionMinutos} min</p>
            <strong>{costo}</strong>
            <span>{vet?.nombreCompleto}</span>
          </aside>
        </div>
      ) : (
        <div className="appointment-review-layout">
          <div className="appointment-review-main">
            <section className="ui-panel appointment-review-card">
              <div className="appointment-section-heading">
                <h2>Resumen de la cita</h2>
                <button className="appointment-edit-button" onClick={() => setStep(1)} type="button">Editar selección</button>
              </div>
              <div className="appointment-details-grid">
                <div className="appointment-detail">
                  <h3><PawPrint size={16} /> Mascota</h3>
                  <div className="appointment-detail-value">
                    <PetAvatar pet={pet} size="small" />
                    <span><strong>{pet.nombre}</strong><small>{pet.especie} · {pesoTexto(pet.pesoActualKg)}</small></span>
                  </div>
                </div>
                <div className="appointment-detail">
                  <h3><Clock3 size={16} /> Servicio</h3>
                  <div className="appointment-detail-value appointment-detail-copy">
                    <span><strong>{service.nombre}</strong><small>{service.nombreCategoria} · {service.duracionMinutos} min</small></span>
                  </div>
                </div>
                <div className="appointment-detail">
                  <h3><UserRound size={16} /> Veterinario</h3>
                  <div className="appointment-detail-value">
                    <span className="appointment-vet-avatar">{vet.iniciales}</span>
                    <span><strong>{vet.nombreCompleto}</strong><small>{vet.especialidadEspecies ?? "Medicina veterinaria general"}</small></span>
                  </div>
                </div>
                <div className="appointment-detail">
                  <h3><CalendarDays size={16} /> Fecha y horario</h3>
                  <div className="appointment-detail-value appointment-detail-copy">
                    <span><strong>{dateLabel} · {hora12(slot.horaInicio)} - {hora12(slot.horaFin)}</strong></span>
                  </div>
                </div>
                <div className="appointment-detail">
                  <h3><MapPin size={16} /> Consultorio</h3>
                  <div className="appointment-detail-value appointment-detail-copy">
                    <span><em>Por asignar en recepción</em></span>
                  </div>
                </div>
                <div className="appointment-detail">
                  <h3><Info size={16} /> Estado inicial</h3>
                  <StatusBadge status="PENDIENTE" />
                </div>
              </div>
            </section>

            <section className="ui-panel appointment-notes-card">
              <h2>Notas para el veterinario <span>(opcional)</span></h2>
              <textarea
                maxLength={500}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Agrega información importante que el veterinario deba conocer..."
                value={notes}
              />
              <div className="appointment-notes-footer">
                <span>Esta información se guardará en tu cita para que el médico la revise antes de atenderte.</span>
                <small>{notes.length} / 500</small>
              </div>
            </section>
          </div>

          <aside className="ui-panel appointment-confirm-card">
            <h2>Confirmación y costo estimado</h2>
            <div className="appointment-cost-service">
              <strong>{service.nombre} ({service.duracionMinutos} min)</strong>
              <b>{costo}</b>
              <small>{precio?.base ? "Tarifa base aplicada" : `Tarifa aplicada: ${pet.especie} · ${pesoTexto(pet.pesoActualKg)}`}</small>
            </div>
            <div className="appointment-cost-total"><span>Costo estimado</span><strong>{costo}</strong></div>
            <div className="appointment-payment-note">
              <Info size={16} />
              <p>Al finalizar la consulta podrás liquidar tu orden en recepción o en línea desde Mis pagos. El monto final puede ajustarse si se requieren insumos o medicamentos adicionales.</p>
            </div>
            <div className="appointment-reminder-note">
              <Bell size={16} />
              <p>Recibirás confirmación y un recordatorio automático 24 horas antes de tu cita.</p>
            </div>
            {errorEnvio && <p className="demo-notice" role="alert">{errorEnvio}</p>}
            <div className="appointment-review-actions">
              <button className="secondary-button" onClick={() => setStep(1)} type="button"><ArrowLeft size={14} /> Anterior</button>
              <button className="primary-button" disabled={enviando} onClick={confirmar} type="button">{enviando ? "Agendando…" : "Confirmar cita"}</button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
