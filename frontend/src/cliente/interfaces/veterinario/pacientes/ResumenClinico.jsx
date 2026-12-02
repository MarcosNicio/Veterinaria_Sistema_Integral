import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Plus, Save, X } from "lucide-react";
import { Link, useOutletContext } from "react-router-dom";
import { api } from "../../../api/client.js";
import { formatoTelefono, textoError } from "../../../api/format.js";
import { useVeterinarioData } from "../../../contexts/VeterinarioDataContext.jsx";
import { dateLabel } from "../../../api/fechasVet.js";
import { VeterinarioPanel } from "../../../components/VeterinarioUI.jsx";

export default function ResumenClinico() {
  const { patient } = useOutletContext();
  const { appointments, consultations, setPatients } = useVeterinarioData();
  const [adding, setAdding] = useState(false);
  const [floatingAlerts, setFloatingAlerts] = useState([]);
  const timersRef = useRef(new Map());

  const dismissAlert = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setFloatingAlerts((current) => current.filter((item) => item.id !== id));
  }, []);

  const pushAlert = useCallback(({ tone = "success", title, message, duration = 4500 }) => {
    const id = `${Date.now()}-${Math.random()}`;
    setFloatingAlerts((current) => [...current, { id, tone, title, message }]);
    if (duration > 0) {
      const timer = window.setTimeout(() => {
        timersRef.current.delete(id);
        setFloatingAlerts((current) => current.filter((item) => item.id !== id));
      }, duration);
      timersRef.current.set(id, timer);
    }
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const recordedAllergiesKey = patient.alergias.filter(isRecordedHistory).join(" · ");

  useEffect(() => {
    if (!recordedAllergiesKey) return;
    const count = patient.alergias.filter(isRecordedHistory).length;
    pushAlert({
      tone: "warning",
      title: count === 1 ? "Alergia importante" : "Alergias importantes",
      message: recordedAllergiesKey,
      duration: 7000,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient.id]);

  const recordItems = [
    ...patient.alergias.filter(isRecordedHistory).map((descripcion) => ({ tipo: "ALERGIA", descripcion })),
    ...patient.enfermedades.filter(isRecordedHistory).map((descripcion) => ({ tipo: "ENFERMEDAD_CRONICA", descripcion })),
    ...patient.cirugias.map((descripcion) => ({ tipo: "CIRUGIA_PREVIA", descripcion })),
    ...(patient.vacunasPrevias ?? []).map((descripcion) => ({ tipo: "VACUNA_PREVIA", descripcion })),
  ];
  const lastAppointment = appointments
    .filter((appointment) => appointment.mascotaId === patient.id && appointment.estado === "COMPLETADA")
    .sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  const lastConsultation = lastAppointment ? consultations[lastAppointment.id] : null;

  async function addAntecedent(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const type = formData.get("tipo");
    const description = String(formData.get("descripcion")).trim();
    if (!description) return;
    try {
      await api(`/api/mascotas/${patient.id}/antecedentes`, { method: "POST", body: { tipo: type, descripcion: description } });
      setPatients((items) => items.map((item) => {
        if (item.id !== patient.id) return item;
        if (type === "ALERGIA") return { ...item, alergias: [...item.alergias.filter(isRecordedHistory), description] };
        if (type === "ENFERMEDAD_CRONICA") return { ...item, enfermedades: [...item.enfermedades.filter(isRecordedHistory), description] };
        if (type === "VACUNA_PREVIA") return { ...item, vacunasPrevias: [...(item.vacunasPrevias ?? []), description] };
        return { ...item, cirugias: [...item.cirugias, description] };
      }));
      setAdding(false);
      pushAlert({
        tone: "success",
        title: "Expediente actualizado",
        message: "Antecedente guardado en el expediente.",
        duration: 4000,
      });
      if (type === "ALERGIA") {
        pushAlert({
          tone: "warning",
          title: "Alergia importante",
          message: description,
          duration: 6000,
        });
      }
    } catch (e) {
      pushAlert({
        tone: "error",
        title: "No se pudo guardar",
        message: textoError(e),
        duration: 5000,
      });
    }
  }

  return (
    <>
      <div className="vet-ehr-summary">
        <div className="vet-main-column">
          <VeterinarioPanel title="Datos del paciente">
            <dl className="vet-record-facts">
              {[
                ["Especie", patient.especie],
                ["Raza", patient.raza],
                ["Sexo", patient.sexo],
                ["Edad", patient.edad],
                ["Peso actual", patient.peso],
                ["Responsable", patient.propietario],
                ["Teléfono", formatoTelefono(patient.telefono)],
                ["Correo", patient.correo],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <div className="vet-emergency-card">
              <strong>Contactos de emergencia</strong>
              <span>{patient.propietario} · {formatoTelefono(patient.telefono)}</span>
              <small>Responsable principal registrado.</small>
            </div>
          </VeterinarioPanel>
          <VeterinarioPanel title="Antecedentes clínicos" action={<button className="secondary-button" onClick={() => setAdding((current) => !current)} type="button"><Plus size={16} /> Agregar antecedente</button>}>
            <div className="vet-antecedent-list">
              {recordItems.map((item, index) => (
                <div className="vet-antecedent-row" key={`${item.tipo}-${index}`}>
                  <strong>{antecedentLabel(item.tipo)}</strong>
                  <span>{item.descripcion}</span>
                </div>
              ))}
              {recordItems.length === 0 && <p className="muted-copy">No hay antecedentes clínicos capturados.</p>}
            </div>
            {adding && <form className="vet-antecedent-form" onSubmit={addAntecedent}>
              <label className="vet-form-field">Tipo<select name="tipo"><option value="ALERGIA">Alergia</option><option value="ENFERMEDAD_CRONICA">Enfermedad crónica</option><option value="CIRUGIA_PREVIA">Cirugía previa</option><option value="VACUNA_PREVIA">Vacunas previas</option></select></label>
              <label className="vet-form-field">Descripción<input name="descripcion" placeholder="Describe el antecedente" required /></label>
              <button className="primary-button" type="submit"><Save size={16} /> Guardar antecedente</button>
            </form>}
          </VeterinarioPanel>
        </div>
        <div className="vet-aside-column">
          <VeterinarioPanel title="Última consulta SOAP" action={lastAppointment && <Link className="vet-link" to={`/veterinario/consultas/${lastAppointment.id}`}>Abrir consulta →</Link>}>
            {lastAppointment ? <>
              <div className="vet-ehr-date-pill">{dateLabel(lastAppointment.fecha)} · {lastAppointment.servicio}</div>
              <div className="vet-soap-preview">
                <div className="vet-soap-field"><small>Motivo</small><strong>{lastConsultation?.motivo ?? (lastAppointment.notas || "Sin motivo registrado.")}</strong></div>
                <div className="vet-soap-field"><small>Diagnóstico</small><strong>{lastConsultation?.diagnostico ?? "Valoración pendiente en la consulta."}</strong></div>
                <div className="vet-soap-field"><small>Plan</small><strong>{lastConsultation?.plan ?? "Revisar el registro SOAP."}</strong></div>
              </div>
            </> : <p className="muted-copy">Sin consultas registradas.</p>}
          </VeterinarioPanel>
          <VeterinarioPanel title="Evolución del peso">
            <WeightChart values={patient.historialPeso} />
            <div className="vet-weight-current"><span>Último registro</span><strong>{patient.peso}</strong></div>
          </VeterinarioPanel>
        </div>
      </div>

      {floatingAlerts.length > 0 && (
        <div className="vet-floating-alerts" aria-live="polite">
          {floatingAlerts.map((alert) => (
            <div className={`vet-floating-alert ${alert.tone}`} key={alert.id} role={alert.tone === "error" ? "alert" : "status"}>
              <span className="vet-floating-alert-icon" aria-hidden="true">
                {alert.tone === "success" ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
              </span>
              <div className="vet-floating-alert-copy">
                {alert.title && <strong>{alert.title}</strong>}
                <span>{alert.message}</span>
              </div>
              <button
                aria-label="Cerrar alerta"
                className="vet-floating-alert-close"
                onClick={() => dismissAlert(alert.id)}
                type="button"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function isRecordedHistory(value) {
  const normalized = value.trim().toLocaleLowerCase("es-MX");
  return normalized.length > 0 && !normalized.includes("ninguna") && !normalized.startsWith("sin ");
}

function antecedentLabel(type) {
  return { ALERGIA: "Alergia", ENFERMEDAD_CRONICA: "Enfermedad crónica", CIRUGIA_PREVIA: "Cirugía previa", VACUNA_PREVIA: "Vacunas previas" }[type] ?? type;
}

function WeightChart({ values }) {
  if (!values.length) return <p className="muted-copy">Aún no hay mediciones de peso registradas.</p>;
  const min = Math.min(...values) - 0.2;
  const max = Math.max(...values) + 0.2;
  const points = values.map((value, index) => `${20 + index * 75},${160 - ((value - min) / (max - min || 1)) * 120}`).join(" ");
  return <div className="vet-weight-chart"><svg viewBox="0 0 340 190" role="img" aria-label={`Curva de peso con ${values.length} registros`}>
    {[35, 75, 115, 155].map((y) => <line key={y} x1="10" x2="330" y1={y} y2={y} stroke="#edf1f2" />)}
    <polyline points={points} />
    {values.map((value, index) => <circle cx={20 + index * 75} cy={160 - ((value - min) / (max - min || 1)) * 120} key={`${index}-${value}`} r="5" />)}
  </svg><div className="vet-chart-labels">{["ENE", "MAR", "JUN", "SEP", "NOV"].slice(0, values.length).map((month) => <span key={month}>{month}</span>)}</div></div>;
}
