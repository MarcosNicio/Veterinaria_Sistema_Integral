import { useState } from "react";
import { Clock3, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../../api/client.js";
import { useApi } from "../../api/useApi.js";
import { moneda } from "../../api/format.js";
import HorariosClinica from "../../components/HorariosClinica.jsx";
import { PageHeader, Panel } from "../../components/InterfazUI.jsx";
import "./clinica.css";

export default function ClinicaServicios() {
  const [category, setCategory] = useState("todos");
  const { datos, cargando, error } = useApi(async () => {
    const [categorias, servicios] = await Promise.all([api("/api/categorias-servicio"), api("/api/servicios")]);
    return { categorias, servicios };
  }, []);

  const servicios = datos?.servicios ?? [];
  const filteredServices = category === "todos" ? servicios : servicios.filter((s) => s.idCategoria === category);

  return (
    <div className="interface-page">
      <PageHeader title="Clínica y Médicos" description="Servicios disponibles y tarifas de referencia." />
      <nav className="module-tabs"><Link to="/cliente/clinica">Médicos veterinarios</Link><Link className="module-tab-active" to="/cliente/clinica/servicios">Servicios y tarifas</Link></nav>
      {cargando && <p className="demo-notice" role="status">Cargando…</p>}
      {error && <p className="demo-notice" role="alert">{error.message}</p>}
      <div className="service-category-row">
        <button className={category === "todos" ? "category-active" : ""} onClick={() => setCategory("todos")} type="button">Todos</button>
        {(datos?.categorias ?? []).map((c) => <button className={category === c.idCategoria ? "category-active" : ""} key={c.idCategoria} onClick={() => setCategory(c.idCategoria)} type="button">{c.nombre}</button>)}
      </div>
      {datos && filteredServices.length === 0 && <div className="empty-state">Esta categoría aún no tiene servicios registrados.</div>}
      <div className="service-catalog">
        {filteredServices.map((service) => (
          <Panel className="clinic-service-card" key={service.idServicio}>
            <span className="service-icon"><Stethoscope size={17} /></span>
            <span className="service-category">{service.nombreCategoria.toUpperCase()}</span>
            <h2>{service.nombre}</h2><p>{service.descripcion ?? "Sin descripción"}</p>
            <div><span><Clock3 size={13} /> {service.duracionMinutos} min</span><strong>{service.tarifas?.length > 0 ? "Desde " : ""}{moneda(service.precioBase)}</strong></div>
            <small>Tarifa de referencia · puede variar por especie y peso.</small>
            <Link className="secondary-button" to={`/cliente/citas/nueva?servicioId=${service.idServicio}`}>Solicitar servicio</Link>
          </Panel>
        ))}
      </div>
      <HorariosClinica titulo="Horario de atención" />
    </div>
  );
}
