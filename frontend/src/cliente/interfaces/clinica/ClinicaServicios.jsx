import { useState } from "react";
import { Clock3, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../../api/client.js";
import { useApi } from "../../api/useApi.js";
import { moneda } from "../../api/format.js";
import HorariosClinica from "../../components/HorariosClinica.jsx";
import { PageHeader, Paginador, Panel } from "../../components/InterfazUI.jsx";
import "./clinica.css";

export default function ClinicaServicios() {
  const [category, setCategory] = useState("todos");
  const { datos, cargando, error } = useApi(async () => {
    const [categorias, servicios] = await Promise.all([api("/api/categorias-servicio"), api("/api/servicios")]);
    return { categorias, servicios };
  }, []);

  const servicios = datos?.servicios ?? [];
  const filteredServices = category === "todos" ? servicios : servicios.filter((s) => s.idCategoria === category);
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
  const paginaActual = Math.min(pagina, Math.max(1, Math.ceil(filteredServices.length / porPagina)));
  const visibles = filteredServices.slice((paginaActual - 1) * porPagina, paginaActual * porPagina);

  return (
    <div className="interface-page">
      <PageHeader title="Clínica y Médicos" description="Servicios disponibles y tarifas de referencia." />
      <p className="demo-notice">Los precios son de referencia: pueden variar según la especie y el peso de tu mascota.</p>
      <nav className="module-tabs"><Link to="/cliente/clinica">Médicos veterinarios</Link><Link className="module-tab-active" to="/cliente/clinica/servicios">Servicios y tarifas</Link></nav>
      {cargando && <p className="demo-notice" role="status">Cargando…</p>}
      {error && <p className="demo-notice" role="alert">{error.message}</p>}
      <div className="service-category-row">
        <button className={category === "todos" ? "category-active" : ""} onClick={() => setCategory("todos")} type="button">Todos</button>
        {(datos?.categorias ?? []).map((c) => <button className={category === c.idCategoria ? "category-active" : ""} key={c.idCategoria} onClick={() => setCategory(c.idCategoria)} type="button">{c.nombre}</button>)}
      </div>
      {datos && filteredServices.length === 0 && <div className="empty-state">Esta categoría aún no tiene servicios registrados.</div>}
      <div className="service-catalog">
        {visibles.map((service) => (
          <Panel className="clinic-service-card" key={service.idServicio}>
            <span className="service-icon"><Stethoscope size={16} /></span>
            <span className="service-category">{service.nombreCategoria.toUpperCase()}</span>
            <h2>{service.nombre}</h2><p>{service.descripcion ?? "Sin descripción"}</p>
            <div><span><Clock3 size={16} /> {service.duracionMinutos} min</span><strong>{service.tarifas?.length > 0 ? "Desde " : ""}{moneda(service.precioBase)}</strong></div>
            <small>Tarifa de referencia · puede variar por especie y peso.</small>
            <Link className="secondary-button" to={`/cliente/citas/nueva?servicioId=${service.idServicio}`}>Solicitar servicio</Link>
          </Panel>
        ))}
      </div>
      {filteredServices.length > 0 && <Paginador onPagina={setPagina} onPorPagina={(n) => { setPorPagina(n); setPagina(1); }} pagina={paginaActual} porPagina={porPagina} total={filteredServices.length} />}
      <HorariosClinica titulo="Horario de atención" />
    </div>
  );
}
