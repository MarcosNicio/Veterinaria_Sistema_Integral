import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client.js";
import { useApi } from "../../api/useApi.js";
import { textoError } from "../../api/format.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { PageHeader, Panel } from "../../components/InterfazUI.jsx";
import "./perfil.css";

const PARENTESCOS = ["Madre / padre", "Hermano/a", "Amigo/a", "Otro"];

export default function ResponsablesExtra() {
  const { usuario } = useAuth();
  const base = `/api/clientes/${usuario.cliente.idCliente}/responsables`;
  const { datos, cargando, error, recargar } = useApi(() => api(base), [base]);
  // `formulario` es null (cerrado), "nuevo" o el responsable que se edita
  const [formulario, setFormulario] = useState(null);
  const [message, setMessage] = useState("");

  async function guardar(event) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const cuerpo = { nombreCompleto: f.get("nombre").trim(), telefono: f.get("telefono").trim(), parentesco: f.get("parentesco") || null };
    try {
      if (formulario === "nuevo") await api(base, { method: "POST", body: cuerpo });
      else await api(`${base}/${formulario.idResponsable}`, { method: "PUT", body: cuerpo });
      setFormulario(null);
      setMessage("Responsable guardado.");
      recargar();
    } catch (e) {
      setMessage(textoError(e));
    }
  }

  async function eliminar(contacto) {
    if (!window.confirm(`¿Eliminar a ${contacto.nombreCompleto}?`)) return;
    try {
      await api(`${base}/${contacto.idResponsable}`, { method: "DELETE" });
      setMessage("Responsable eliminado.");
      recargar();
    } catch (e) {
      setMessage(textoError(e));
    }
  }

  const editando = formulario && formulario !== "nuevo" ? formulario : null;
  // Si el parentesco guardado no está en la lista, se agrega para no perderlo al editar
  const opciones = editando?.parentesco && !PARENTESCOS.includes(editando.parentesco) ? [...PARENTESCOS, editando.parentesco] : PARENTESCOS;

  return (
    <div className="interface-page">
      <PageHeader eyebrow={<Link to="/cliente/perfil">Mi perfil</Link>} title="Responsables extra" description="Personas autorizadas para acompañar o recoger a tus mascotas." action={<button className="primary-button" onClick={() => setFormulario(formulario ? null : "nuevo")} type="button">{formulario ? "Cancelar" : "+ Agregar responsable"}</button>} />
      <Panel className="contacts-panel">
        {cargando && <p className="empty-state">Cargando…</p>}
        {error && <p className="empty-state" role="alert">{error.message}</p>}
        {datos?.length === 0 && <p className="empty-state">Aún no tienes responsables extra registrados.</p>}
        {datos?.length > 0 && <div className="responsive-table"><table><thead><tr><th>Nombre completo</th><th>Teléfono</th><th>Parentesco</th><th>Acciones</th></tr></thead><tbody>
          {datos.map((c) => <tr key={c.idResponsable}><td>{c.nombreCompleto}</td><td>{c.telefono}</td><td>{c.parentesco ?? "—"}</td><td><button className="table-action" onClick={() => setFormulario(c)} type="button">Editar</button><button className="table-action danger" onClick={() => eliminar(c)} type="button">Eliminar</button></td></tr>)}
        </tbody></table></div>}
      </Panel>
      {formulario && (
        <Panel title={editando ? "Editar responsable" : "Nuevo responsable"} className="new-contact-panel">
          <form key={editando?.idResponsable ?? "nuevo"} onSubmit={guardar}>
            <div className="form-grid">
              <label className="form-field">Nombre completo<input defaultValue={editando?.nombreCompleto} maxLength={150} name="nombre" placeholder="Nombre y apellidos" required /></label>
              <label className="form-field">Teléfono<input defaultValue={editando?.telefono} maxLength={20} name="telefono" placeholder="55 1234 5678" required type="tel" /></label>
              <label className="form-field">Parentesco<select defaultValue={editando?.parentesco ?? ""} name="parentesco"><option value="">Sin especificar</option>{opciones.map((p) => <option key={p}>{p}</option>)}</select></label>
            </div>
            <div className="form-actions"><button className="primary-button" type="submit">Guardar responsable</button></div>
          </form>
        </Panel>
      )}
      {message && <p className="demo-notice" role="status">{message}</p>}
    </div>
  );
}
