import { CalendarClock } from "lucide-react";
import { useVeterinarioData } from "../../../contexts/VeterinarioDataContext.jsx";
import { dateLabel, dateOffset } from "../../../api/fechasVet.js";
import { VeterinarioPageHeader, VeterinarioPanel } from "../../../components/VeterinarioUI.jsx";

const reasonLabels = { CIRUGIA: "Cirugía", PERSONAL: "Personal", DIA_LIBRE: "Día libre" };

export default function MiDisponibilidad() {
  const { blocks, schedule: professionalSchedule } = useVeterinarioData();
  const orderedBlocks = [...blocks].sort((a, b) => a.fechaInicio.localeCompare(b.fechaInicio) || a.horaInicio.localeCompare(b.horaInicio));

  return (
    <div className="vet-page">
      <VeterinarioPageHeader title="Mi disponibilidad" description="Consulta tu horario semanal y los bloqueos registrados por la clínica." action={<span className="vet-profile-pill"><CalendarClock size={15} /> Horario de la clínica</span>} />
      <div className="vet-page-grid">
        <div className="vet-main-column">
          <VeterinarioPanel title="Horario semanal">
            <div className="vet-table-wrap"><table><thead><tr><th>Día</th><th>Horario</th><th>Consultorio</th></tr></thead><tbody>
              {professionalSchedule.map((day) => <tr key={day.dia}><td>{day.dia}</td><td>{day.horario}</td><td>{day.consultorio}</td></tr>)}
            </tbody></table></div>
            <p className="muted-copy">Tu horario laboral lo administra la clínica.</p>
          </VeterinarioPanel>
          <VeterinarioPanel title="Bloqueos registrados" action={<span className="vet-cell-muted">{blocks.length} en total</span>}>
            {orderedBlocks.length ? <div className="vet-block-list">{orderedBlocks.map((block) => <article className="vet-block-card" key={block.id}>
              <span className="vet-block-icon"><CalendarClock size={16} /></span>
              <span><strong>{reasonLabels[block.motivo] ?? block.motivo}</strong><small>{dateLabel(block.fechaInicio)}{block.fechaFin !== block.fechaInicio ? ` – ${dateLabel(block.fechaFin)}` : ""} · {block.horaInicio}–{block.horaFin}</small>{block.notas && <small>{block.notas}</small>}</span>
            </article>)}</div> : <p className="empty-state">No tienes bloqueos registrados.</p>}
          </VeterinarioPanel>
        </div>
        <VeterinarioPanel title="Gestión de bloqueos">
          <p className="muted-copy">Los bloqueos de disponibilidad (cirugías, permisos y días libres) los registra el administrador de la clínica. Si necesitas bloquear un horario, solicítalo a administración.</p>
        </VeterinarioPanel>
      </div>
    </div>
  );
}

