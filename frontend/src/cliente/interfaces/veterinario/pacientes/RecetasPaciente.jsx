import { FileText } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import { BotonPdfReceta } from "../../../components/DocumentosClinicos.jsx";
import { useVeterinarioData } from "../../../contexts/VeterinarioDataContext.jsx";
import { dateLabel } from "../../../api/fechasVet.js";
import { VeterinarioPanel } from "../../../components/VeterinarioUI.jsx";

export default function RecetasPaciente() {
  const { patient } = useOutletContext();
  const { appointments, consultations } = useVeterinarioData();
  const recipes = appointments
    .filter((appointment) => appointment.mascotaId === patient.id && appointment.estado === "COMPLETADA" && consultations[appointment.id]?.receta?.idReceta)
    .map((appointment) => ({ appointment, prescription: consultations[appointment.id].receta }));

  return (
    <VeterinarioPanel title="Recetas médicas" action={<span className="vet-cell-muted">{recipes.length} recetas en el expediente</span>}>
      {recipes.length ? recipes.map(({ appointment, prescription }) => (
        <article className="vet-prescription-card" key={appointment.id}>
          <span className="vet-prescription-icon"><FileText size={18} /></span>
          <span><strong>{prescription.medicamento}</strong><small>{dateLabel(appointment.fecha)} · {appointment.servicio}</small><small>{prescription.indicaciones || "Sin indicaciones adicionales"}</small></span>
          <BotonPdfReceta idReceta={prescription.idReceta} />
        </article>
      )) : <p className="empty-state">No hay recetas registradas para este paciente.</p>}
    </VeterinarioPanel>
  );
}
