import { api } from "../api/client.js";
import { useApi } from "../api/useApi.js";
import { Panel } from "./InterfazUI.jsx";

const hora12 = (hhmm) => new Date(`2000-01-01T${hhmm.slice(0, 5)}:00`).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });

// Horarios generales de la clínica desde GET /api/config/horarios-clinica
export default function HorariosClinica({ titulo = "Horarios generales de la clínica" }) {
  const { datos, error } = useApi(() => api("/api/config/horarios-clinica"), []);
  // Se muestra de lunes a domingo (el backend entrega 0 = domingo)
  const dias = datos ? [...datos].sort((a, b) => ((a.diaSemana + 6) % 7) - ((b.diaSemana + 6) % 7)) : [];
  return (
    <Panel title={titulo} className="clinic-hours">
      {error && <p className="muted-copy">No se pudieron cargar los horarios.</p>}
      <div className="hours-grid">
        {dias.map((d) => (
          <p key={d.diaSemana}><strong>{d.nombreDia}</strong><span>{d.laborable ? `${hora12(d.horaApertura)} – ${hora12(d.horaCierre)}` : "Cerrado"}</span></p>
        ))}
      </div>
    </Panel>
  );
}
