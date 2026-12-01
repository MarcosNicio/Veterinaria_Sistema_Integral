import { useState } from "react";
import { Download, FileText } from "lucide-react";
import { Link } from "react-router-dom";
import { descargarPdf } from "../api/client.js";
import { fechaCorta } from "../api/format.js";
import { Panel, StatusBadge } from "./InterfazUI.jsx";

export function BotonPdfReceta({ idReceta }) {
  const [error, setError] = useState("");
  const [bajando, setBajando] = useState(false);
  async function bajar() {
    setBajando(true);
    setError("");
    try { await descargarPdf(`/api/recetas/${idReceta}/pdf`, `receta-${idReceta}.pdf`); }
    catch (e) { setError(e.message); }
    finally { setBajando(false); }
  }
  return (
    <>
      <button className="secondary-button" disabled={bajando} onClick={bajar} type="button"><Download size={15} /> {bajando ? "Generando…" : "Descargar PDF"}</button>
      {error && <small role="alert">{error}</small>}
    </>
  );
}

// Tarjeta de receta; muestra los dos campos reales de RECETAS_MEDICAS
export function TarjetaReceta({ receta, mostrarMascota }) {
  return (
    <Panel className="recipe-card">
      <span className="recipe-icon"><FileText size={19} /></span>
      <div>
        <h2>{mostrarMascota ? `${receta.nombreMascota} · ` : ""}{receta.medicamentosDosis}</h2>
        <p>{fechaCorta(receta.fechaEmision)} · {receta.nombreVeterinario}</p>
        <strong>Indicaciones</strong>
        <p>{receta.indicaciones ?? "Sin indicaciones adicionales"}</p>
      </div>
      <BotonPdfReceta idReceta={receta.idReceta} />
    </Panel>
  );
}

// Tabla del carnet. `estado` solo viene en la última dosis de cada biológico.
export function TablaCarnet({ filas, mostrarMascota }) {
  if (filas.length === 0) return <div className="empty-state">Aún no hay vacunas ni desparasitaciones registradas.</div>;
  return (
    <div className="responsive-table">
      <table>
        <thead><tr>{mostrarMascota && <th>Mascota</th>}<th>Tipo</th><th>Biológico</th><th>Lote</th><th>Aplicación</th><th>Próxima dosis</th><th>Estado</th></tr></thead>
        <tbody>
          {filas.map((v) => (
            <tr key={v.idCarnet}>
              {mostrarMascota && <td>{v.nombreMascota}</td>}
              <td>{v.tipo === "VACUNA" ? "Vacuna" : "Desparasitación"}</td>
              <td>{v.nombreBiologico}</td>
              <td>{v.lote ?? "—"}</td>
              <td>{fechaCorta(v.fechaAplicacion)}</td>
              <td>{v.fechaProximaDosis ? fechaCorta(v.fechaProximaDosis) : "—"}</td>
              <td>
                {v.estado ? <StatusBadge status={v.estado} /> : "—"}
                {(v.estado === "PROXIMA" || v.estado === "VENCIDA") && <> <Link className="text-link" to="/cliente/citas/nueva">Agendar</Link></>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
