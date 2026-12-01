import { Link, useLocation, useParams } from "react-router-dom";
import { api } from "../../api/client.js";
import { useApi } from "../../api/useApi.js";
import { edadTexto, fechaCorta, fechaHora, folio, pesoTexto } from "../../api/format.js";
import { PageHeader, PetAvatar, Panel, StatusBadge } from "../../components/InterfazUI.jsx";
import { TarjetaReceta, TablaCarnet } from "../../components/DocumentosClinicos.jsx";
import "./mascotas.css";

const tabs = [
  { label: "Resumen", suffix: "" },
  { label: "Historial clínico", suffix: "/historial" },
  { label: "Recetas", suffix: "/recetas" },
  { label: "Carnet digital", suffix: "/carnet" },
];

const TIPOS_ANTECEDENTE = [
  ["ALERGIA", "Alergias"],
  ["ENFERMEDAD_CRONICA", "Enfermedad crónica"],
  ["CIRUGIA_PREVIA", "Cirugía previa"],
];

const SEXO = { MACHO: "Macho", HEMBRA: "Hembra" };

function Antecedentes({ antecedentes }) {
  return TIPOS_ANTECEDENTE.map(([tipo, titulo]) => {
    const items = antecedentes.filter((a) => a.tipo === tipo);
    return (
      <div className="history-item" key={tipo}>
        <strong>{titulo}</strong>
        {items.length === 0 ? <span>Ninguno registrado</span> : items.map((a) => <span key={a.idAntecedente}>{a.descripcion}</span>)}
      </div>
    );
  });
}

export default function ExpedienteMascota({ pestañaInicial = "Resumen" }) {
  const { id } = useParams();
  const location = useLocation();
  const activeTab = tabs.find((tab) => tab.suffix && location.pathname.endsWith(tab.suffix))?.label ?? pestañaInicial;
  const { datos, cargando, error } = useApi(async () => {
    const [pet, expediente, carnet] = await Promise.all([
      api(`/api/mascotas/${id}`),
      api(`/api/expediente/mascota/${id}`),
      api("/api/expediente/mi-carnet", { query: { idMascota: id } }),
    ]);
    return { pet, expediente, carnet };
  }, [id]);

  if (cargando) return <p className="demo-notice" role="status">Cargando expediente…</p>;
  if (error) return <p className="demo-notice" role="alert">{error.status === 403 || error.status === 404 ? "No se encontró la mascota." : error.message}</p>;

  const { pet, expediente, carnet } = datos;
  const { consultas } = expediente;
  const ultima = consultas[0];
  const recetas = consultas.flatMap((c) => c.recetas.map((r) => ({
    ...r, nombreMascota: pet.nombre, nombreVeterinario: c.nombreVeterinario,
  })));
  const resumen = `${pet.especie} · ${pet.raza ?? "Sin raza"} · ${edadTexto(pet.fechaNacimiento)} · ${pesoTexto(pet.pesoActualKg)}`;

  return (
    <div className="interface-page">
      <PageHeader eyebrow={<Link to="/cliente/mascotas">Mis mascotas</Link>} title={`Expediente de ${pet.nombre}`} description={resumen} />
      <section className="record-pet-banner">
        <PetAvatar pet={pet} />
        <div><strong>{pet.nombre}</strong><span>{resumen} · {folio("PAC", pet.idMascota)}</span></div>
        <StatusBadge status={pet.activo ? "ACTIVA" : "INACTIVA"} />
        <Link to={`/cliente/mascotas/${pet.idMascota}/editar`}>Editar ficha</Link>
      </section>
      <nav className="record-tabs" aria-label="Pestañas del expediente">
        {tabs.map((tab) => <Link className={activeTab === tab.label ? "record-tab-active" : ""} key={tab.label} to={`/cliente/mascotas/${pet.idMascota}${tab.suffix}`}>{tab.label}</Link>)}
      </nav>

      {activeTab === "Resumen" && <div className="record-summary-grid">
        <Panel title={`Ficha de ${pet.nombre}`}><dl className="record-facts">{[["Especie", pet.especie], ["Raza", pet.raza ?? "Sin especificar"], ["Peso", pesoTexto(pet.pesoActualKg)], ["Sexo", SEXO[pet.sexo] ?? pet.sexo], ["Esterilización", pet.esterilizado ? "Esterilizado/a" : "No esterilizado/a"]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></Panel>
        <Panel title="Antecedentes clínicos"><Antecedentes antecedentes={expediente.antecedentes} /></Panel>
        <Panel className="record-wide" title="Última consulta" action={<Link className="text-link" to={`/cliente/mascotas/${pet.idMascota}/historial`}>Ver historial <span aria-hidden="true">→</span></Link>}>
          {ultima
            ? <><strong>{ultima.motivoConsulta} · {fechaCorta(ultima.fechaConsulta)}</strong><p className="muted-copy">Diagnóstico: {ultima.diagnostico}</p></>
            : <p className="muted-copy">Aún no tiene consultas registradas.</p>}
        </Panel>
      </div>}

      {activeTab === "Historial clínico" && <div className="record-summary-grid">
        <Panel title="Consultas SOAP">
          {consultas.length === 0 && <p className="muted-copy">Aún no tiene consultas registradas.</p>}
          {consultas.map((c) => (
            <article className="soap-entry" key={c.idConsulta}>
              <span>{fechaHora(c.fechaConsulta)}</span>
              <strong>{c.motivoConsulta}</strong>
              <p>
                {[c.nombreVeterinario, c.pesoKg != null && `${c.pesoKg} kg`, c.temperaturaC != null && `${c.temperaturaC} °C`,
                  c.frecuenciaCardiaca != null && `${c.frecuenciaCardiaca} lpm`, c.frecuenciaRespiratoria != null && `${c.frecuenciaRespiratoria} rpm`]
                  .filter(Boolean).join(" · ")}
              </p>
              <p><b>Diagnóstico:</b> {c.diagnostico}</p>
              <p><b>Plan:</b> {c.observacionesPlan ?? "Sin observaciones"}</p>
            </article>
          ))}
        </Panel>
        <div>
          <Panel title="Alertas y antecedentes permanentes"><Antecedentes antecedentes={expediente.antecedentes} /></Panel>
          <Panel title="Resumen de visitas">
            <div className="history-item"><strong>Consultas registradas</strong><span>{consultas.length}</span></div>
            <div className="history-item"><strong>Última atención</strong><span>{ultima ? fechaCorta(ultima.fechaConsulta) : "—"}</span></div>
          </Panel>
        </div>
      </div>}

      {activeTab === "Recetas" && <div className="recipe-list">
        {recetas.length === 0 && <div className="empty-state">Aún no hay recetas emitidas.</div>}
        {recetas.map((r) => <TarjetaReceta key={r.idReceta} receta={r} />)}
      </div>}

      {activeTab === "Carnet digital" && <Panel title="Vacunación y desparasitación" className="vaccine-table-panel"><TablaCarnet filas={carnet} /></Panel>}
    </div>
  );
}
