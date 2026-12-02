import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, NavLink, Outlet, useParams } from "react-router-dom";
import { useVeterinarioData } from "../../../contexts/VeterinarioDataContext.jsx";
import { AnimalAvatar, EstadoVeterinario, VeterinarioPageHeader } from "../../../components/VeterinarioUI.jsx";

const consultationTabs = [
  { label: "Consulta SOAP", suffix: "" },
  { label: "Receta médica", suffix: "/receta" },
  { label: "Carnet de vacunación", suffix: "/carnet" },
  { label: "Servicios e insumos", suffix: "/servicios" },
];

export default function ConsultaLayout() {
  const { citaId } = useParams();
  const { getAppointment, getPatient, cargarExpediente, iniciarAtencion } = useVeterinarioData();
  const appointment = getAppointment(citaId);
  const [aviso, setAviso] = useState("");
  useEffect(() => {
    if (!appointment) return;
    cargarExpediente(appointment.mascotaId).catch(() => {});
    if (appointment.estado === "EN_SALA_ESPERA") iniciarAtencion(appointment.id).catch((e) => setAviso(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointment?.id]);
  const patient = appointment && getPatient(appointment.mascotaId);

  if (!appointment || !patient) {
    return <div className="vet-page"><VeterinarioPageHeader title="Consulta no encontrada" description="No existe esa cita en tu agenda." /><Link className="secondary-button" to="/veterinario/agenda">Regresar a la agenda</Link></div>;
  }

  return (
    <div className="vet-page">
      <div className="vet-back-bar">
        <Link className="secondary-button vet-back-button" to={`/veterinario/citas/${appointment.id}`}>
          <ArrowLeft size={16} /> Volver al detalle de la cita
        </Link>
      </div>
      <VeterinarioPageHeader
        title={`Atención clínica · ${patient.nombre}`}
        description={`${patient.especie} · ${appointment.servicio} · Responsable: ${appointment.propietario}`}
        action={<EstadoVeterinario status={appointment.estado} />}
      />
      <div className="vet-consultation-patient">
        <AnimalAvatar patient={patient} size="small" />
        <span><strong>{patient.nombre}</strong><small>{patient.especie} · {patient.raza} · {patient.edad} · {patient.peso}</small></span>
        <span className="vet-consultation-meta">{appointment.hora} · {appointment.consultorio}</span>
        <Link className="vet-link" to={`/veterinario/pacientes/${patient.id}`}>Abrir EHR →</Link>
      </div>
      {appointment.estado === "COMPLETADA" && <div className="demo-notice">Esta consulta ya fue finalizada. Consulta el expediente para revisar sus datos.</div>}
      {appointment.estado === "PENDIENTE" && <div className="demo-notice">El paciente aún no tiene registrada su llegada en recepción; la consulta no se puede finalizar hasta entonces.</div>}
      {aviso && <div className="demo-notice" role="alert">{aviso}</div>}
      <nav className="vet-workflow-tabs" aria-label="Secciones de la atención">
        {consultationTabs.map((tab) => <NavLink end={tab.suffix === ""} key={tab.label} to={`/veterinario/consultas/${appointment.id}${tab.suffix}`}>{tab.label}</NavLink>)}
      </nav>
      <Outlet context={{ appointment, patient, isReadOnly: appointment.estado === "COMPLETADA" || appointment.estado === "CANCELADA" || appointment.estado === "NO_SHOW" }} />
    </div>
  );
}
