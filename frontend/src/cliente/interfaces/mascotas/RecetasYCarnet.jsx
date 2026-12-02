import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client.js";
import { useApi } from "../../api/useApi.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { PageHeader, Panel } from "../../components/InterfazUI.jsx";
import { TablaCarnet, TarjetaReceta } from "../../components/DocumentosClinicos.jsx";
import "./mascotas.css";

// Centro global de documentos clínicos: recetas en PDF y carnet consolidado de todas las mascotas.
export default function RecetasYCarnet() {
  const { usuario } = useAuth();
  const [seccion, setSeccion] = useState("recetas");
  const [mascotaId, setMascotaId] = useState("TODAS");
  const { datos, cargando, error } = useApi(async () => {
    const [mascotas, recetas, carnet] = await Promise.all([
      api(`/api/mascotas/cliente/${usuario.cliente.idCliente}`),
      api("/api/expediente/mis-recetas"),
      api("/api/expediente/mi-carnet"),
    ]);
    return { mascotas, recetas, carnet };
  }, [usuario.cliente.idCliente]);

  if (cargando) return <p className="demo-notice" role="status">Cargando documentos…</p>;
  if (error) return <p className="demo-notice" role="alert">{error.message}</p>;
  const { mascotas, recetas, carnet } = datos;

  if (mascotas.length === 0) {
    return (
      <div className="interface-page">
        <PageHeader title="Recetas y Carnet" description="Tus documentos clínicos en un solo lugar." />
        <div className="empty-state">Aún no tienes mascotas registradas. <Link to="/cliente/mascotas/nueva">Registra la primera</Link>.</div>
      </div>
    );
  }

  const coincide = (m) => mascotaId === "TODAS" || String(m.idMascota) === mascotaId;
  const recetasVisibles = recetas.filter(coincide);
  const carnetVisible = carnet.filter(coincide);

  return (
    <div className="interface-page">
      <PageHeader title="Recetas y Carnet" description="Recetas descargables en PDF y carnet de vacunación de todas tus mascotas." />
      <div className="filter-toolbar">
        <label className="filter-select">Mascota
          <select aria-label="Filtrar por mascota" onChange={(e) => setMascotaId(e.target.value)} value={mascotaId}>
            <option value="TODAS">Todas mis mascotas</option>
            {mascotas.map((m) => <option key={m.idMascota} value={m.idMascota}>{m.nombre}</option>)}
          </select>
        </label>
      </div>
      <nav className="record-tabs" aria-label="Secciones">
        <a className={seccion === "recetas" ? "record-tab-active" : ""} href="#recetas" onClick={(e) => { e.preventDefault(); setSeccion("recetas"); }}>Recetas médicas</a>
        <a className={seccion === "carnet" ? "record-tab-active" : ""} href="#carnet" onClick={(e) => { e.preventDefault(); setSeccion("carnet"); }}>Historial de vacunación y desparasitación</a>
      </nav>
      {seccion === "recetas" ? (
        <div className="recipe-list">
          {recetasVisibles.length === 0 && <div className="empty-state">No hay recetas emitidas.</div>}
          {recetasVisibles.map((r) => <TarjetaReceta key={r.idReceta} mostrarMascota receta={r} />)}
        </div>
      ) : (
        <Panel title="Historial de vacunación y desparasitación" className="vaccine-table-panel"><TablaCarnet filas={carnetVisible} mostrarMascota /></Panel>
      )}
    </div>
  );
}
