import { useState } from "react";
import { MoreHorizontal, Plus, Scale, Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../api/client.js";
import { useApi } from "../../api/useApi.js";
import { edadTexto, folio, pesoTexto, textoError } from "../../api/format.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { PageHeader, Paginador, Panel, PetAvatar, StatusBadge } from "../../components/InterfazUI.jsx";
import "./mascotas.css";

const SEXO = { MACHO: "Macho", HEMBRA: "Hembra" };

export default function MisMascotas() {
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const [estado, setEstado] = useState("TODAS");
  const [especie, setEspecie] = useState("TODAS");
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
  const [menuAbierto, setMenuAbierto] = useState(null);
  const [mensaje, setMensaje] = useState("");
  const { datos, cargando, error, recargar } = useApi(
    () => api(`/api/mascotas/cliente/${usuario.cliente.idCliente}`, { query: { incluirInactivas: true } }),
    [usuario.cliente.idCliente],
  );

  async function cambiarEstado(pet) {
    setMenuAbierto(null);
    const desactivar = pet.activo;
    const texto = desactivar
      ? `¿Desactivar a ${pet.nombre}? Conservará su historial y podrás reactivarla después.`
      : `¿Reactivar a ${pet.nombre}?`;
    if (!window.confirm(texto)) return;
    try {
      await api(`/api/mascotas/${pet.idMascota}/${desactivar ? "desactivar" : "reactivar"}`, { method: "PATCH" });
      setMensaje("");
      recargar();
    } catch (e) {
      setMensaje(textoError(e));
    }
  }

  if (cargando) return <p className="demo-notice" role="status">Cargando mascotas…</p>;
  if (error) return <p className="demo-notice" role="alert">{error.message}</p>;

  const total = datos.length;
  const activas = datos.filter((p) => p.activo).length;
  const especies = [...new Set(datos.map((p) => p.especie).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
  const termino = busqueda.trim().toLocaleLowerCase("es-MX");
  // Búsqueda por nombre, raza, especie o folio de la mascota
  const filtradas = datos.filter((p) => (estado === "TODAS" || (estado === "ACTIVAS" ? p.activo : !p.activo))
    && (especie === "TODAS" || p.especie === especie)
    && (!termino || [p.nombre, p.raza, p.especie, folio("PAC", p.idMascota)].join(" ").toLocaleLowerCase("es-MX").includes(termino)));
  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(filtradas.length / porPagina)));
  const visibles = filtradas.slice((paginaActual - 1) * porPagina, paginaActual * porPagina);

  return (
    <div className="interface-page">
      <PageHeader
        title="Mis mascotas"
        description="Perfiles, información y accesos rápidos a sus expedientes."
        action={<Link className="primary-button" to="/cliente/mascotas/nueva"><Plus size={16} /> Registrar mascota</Link>}
      />
      <div className="filter-toolbar">
        <div className="filter-label-group"><strong>Todas las mascotas <span>{total}</span></strong><span>Activas <span>{activas}</span></span></div>
        <label className="filter-search"><Search size={16} /><input aria-label="Buscar mascotas" onChange={(e) => { setBusqueda(e.target.value); setPagina(1); }} placeholder="Buscar por nombre, raza o folio…" value={busqueda} /></label>
        <label className="filter-select">Especie
          <select aria-label="Filtrar por especie" onChange={(e) => { setEspecie(e.target.value); setPagina(1); }} value={especie}>
            <option value="TODAS">Todas</option>{especies.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </label>
        <label className="filter-select">Estado
          <select aria-label="Filtrar mascotas" onChange={(e) => { setEstado(e.target.value); setPagina(1); }} value={estado}>
            <option value="TODAS">Todas</option><option value="ACTIVAS">Activas</option><option value="INACTIVAS">Inactivas</option>
          </select>
        </label>
      </div>
      {mensaje && <p className="demo-notice" role="alert">{mensaje}</p>}
      {total === 0 && <div className="empty-state">Aún no tienes mascotas registradas. <Link to="/cliente/mascotas/nueva">Registra la primera</Link>.</div>}
      {total > 0 && filtradas.length === 0 && <div className="empty-state">Ninguna mascota coincide con la búsqueda o los filtros.</div>}
      <div className="pets-page-grid">
        {visibles.map((pet) => (
          <Panel className="pet-profile-card" key={pet.idMascota}>
            <div className="pet-profile-heading">
              <PetAvatar pet={pet} />
              <div>
                <h2>{pet.nombre}</h2>
                <p>{pet.especie} · {edadTexto(pet.fechaNacimiento)} · {folio("PAC", pet.idMascota)}</p>
                <StatusBadge status={pet.activo ? "ACTIVA" : "INACTIVA"} />
              </div>
              <div style={{ position: "relative", marginLeft: "auto" }}>
                <button aria-label={`Opciones de ${pet.nombre}`} className="icon-button" onClick={() => setMenuAbierto(menuAbierto === pet.idMascota ? null : pet.idMascota)} type="button"><MoreHorizontal size={20} /></button>
                {menuAbierto === pet.idMascota && (
                  <div className="user-dropdown" style={{ right: 0 }}>
                    <button onClick={() => navigate(`/cliente/mascotas/${pet.idMascota}/editar`)} type="button">Editar mascota</button>
                    <button onClick={() => cambiarEstado(pet)} type="button">{pet.activo ? "Desactivar mascota" : "Reactivar mascota"}</button>
                  </div>
                )}
              </div>
            </div>
            <dl className="pet-attributes">
              <div><dt>Raza</dt><dd>{pet.raza ?? "Sin especificar"}</dd></div><div><dt>Peso actual</dt><dd><Scale size={16} /> {pesoTexto(pet.pesoActualKg)}</dd></div>
              <div><dt>Sexo</dt><dd>{SEXO[pet.sexo] ?? pet.sexo}</dd></div><div><dt>Esterilización</dt><dd>{pet.esterilizado ? "Esterilizado/a" : "No esterilizado/a"}</dd></div>
            </dl>
            <div className="pet-card-actions"><Link to={`/cliente/mascotas/${pet.idMascota}`}>Ver expediente</Link></div>
          </Panel>
        ))}
      </div>
      {filtradas.length > 0 && <Paginador onPagina={setPagina} onPorPagina={(n) => { setPorPagina(n); setPagina(1); }} pagina={paginaActual} porPagina={porPagina} total={filtradas.length} />}
    </div>
  );
}
