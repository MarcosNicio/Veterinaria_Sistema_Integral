import { useState } from "react";
import { ShieldCheck, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { api, urlArchivo } from "../../api/client.js";
import { textoError } from "../../api/format.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import { PageHeader, Panel } from "../../components/InterfazUI.jsx";
import "./perfil.css";

const PASSWORD_VALIDA = /^(?=.*\p{L})(?=.*\d).{8,72}$/u;

export default function MiPerfil() {
  const { usuario, recargarPerfil } = useAuth();
  const cliente = usuario.cliente;
  const [tab, setTab] = useState("datos");
  const [message, setMessage] = useState("");
  const [guardando, setGuardando] = useState(false);
  const iniciales = `${cliente.nombre[0]}${cliente.apellidos[0]}`.toUpperCase();

  async function guardarDatos(event) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    setGuardando(true);
    try {
      await api(`/api/clientes/${cliente.idCliente}`, {
        method: "PUT",
        body: {
          idUsuario: usuario.idUsuario,
          nombre: f.get("nombre").trim(),
          apellidos: f.get("apellidos").trim(),
          telefono: f.get("telefono").trim(),
          direccion: f.get("direccion").trim() || null,
          responsivaUrl: cliente.responsivaUrl ?? null,
        },
      });
      await recargarPerfil();
      setMessage("Datos actualizados correctamente.");
    } catch (e) {
      setMessage(textoError(e));
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarPassword(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const f = new FormData(form);
    if (f.get("password") !== f.get("confirmPassword")) {
      setMessage("La nueva contraseña y su confirmación no coinciden.");
      return;
    }
    if (!PASSWORD_VALIDA.test(f.get("password"))) {
      setMessage("La nueva contraseña debe tener de 8 a 72 caracteres, con al menos una letra y un número.");
      return;
    }
    setGuardando(true);
    try {
      await api("/api/auth/cambiar-password", { method: "PATCH", body: { passwordActual: f.get("actual"), nuevaPassword: f.get("password") } });
      form.reset();
      setMessage("Contraseña actualizada correctamente.");
    } catch (e) {
      setMessage(textoError(e));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="interface-page">
      <PageHeader title="Mi perfil y seguridad" description="Actualiza tus datos y administra la seguridad de tu cuenta." />
      <nav className="module-tabs">
        <button className={tab === "datos" ? "module-tab-active" : ""} onClick={() => { setTab("datos"); setMessage(""); }} type="button"><UserRound size={14} /> Datos personales</button>
        <button className={tab === "seguridad" ? "module-tab-active" : ""} onClick={() => { setTab("seguridad"); setMessage(""); }} type="button"><ShieldCheck size={14} /> Seguridad</button>
        <Link to="/cliente/perfil/responsables">Responsables extra</Link>
      </nav>
      {tab === "datos" ? (
        <Panel className="profile-form-panel">
          <div className="profile-avatar-row"><span className="avatar">{iniciales}</span><div><strong>{cliente.nombre} {cliente.apellidos}</strong><small>{cliente.codigoCliente}</small></div></div>
          <form onSubmit={guardarDatos}>
            <div className="form-grid">
              <label className="form-field">Nombre<input defaultValue={cliente.nombre} maxLength={80} name="nombre" required /></label>
              <label className="form-field">Apellidos<input defaultValue={cliente.apellidos} maxLength={100} name="apellidos" required /></label>
              <label className="form-field">Correo electrónico<input readOnly type="email" value={usuario.correo} /></label>
              <label className="form-field">Teléfono<input defaultValue={cliente.telefono} maxLength={20} name="telefono" required type="tel" /></label>
              <label className="form-field">Dirección<input defaultValue={cliente.direccion ?? ""} maxLength={255} name="direccion" /></label>
            </div>
            <div className="responsiva-card"><span className="file-badge">PDF</span>
              <span><strong>Carta responsiva</strong><small>{cliente.responsivaUrl ? "Documento registrado" : "Sin carta responsiva digital registrada (se gestiona en recepción)"}</small></span>
              {cliente.responsivaUrl && <a href={urlArchivo(cliente.responsivaUrl)} rel="noreferrer" target="_blank">Ver documento</a>}
            </div>
            <div className="form-actions"><button className="primary-button" disabled={guardando} type="submit">Guardar cambios</button></div>
          </form>
        </Panel>
      ) : (
        <Panel className="security-panel" title="Cambiar contraseña">
          <p className="muted-copy">Usa de 8 a 72 caracteres, con al menos una letra y un número.</p>
          <form className="security-form" onSubmit={cambiarPassword}>
            <label className="form-field">Contraseña actual<input autoComplete="current-password" name="actual" required type="password" /></label>
            <label className="form-field">Nueva contraseña<input autoComplete="new-password" maxLength={72} minLength={8} name="password" required type="password" /></label>
            <label className="form-field">Confirmar nueva contraseña<input autoComplete="new-password" maxLength={72} minLength={8} name="confirmPassword" required type="password" /></label>
            <div className="form-actions"><button className="primary-button" disabled={guardando} type="submit">Actualizar contraseña</button></div>
          </form>
        </Panel>
      )}
      {message && <p className="demo-notice" role="status">{message}</p>}
    </div>
  );
}
