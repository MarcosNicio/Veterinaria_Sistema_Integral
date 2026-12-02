import { useState } from "react";
import { Heart, PawPrint } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { DemoNotice } from "../../components/InterfazUI.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";
import "./acceso.css";

const SOLO_LETRAS = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ][A-Za-zÁÉÍÓÚÜÑáéíóúüñ' .-]*$/;

// Validación de los campos antes de enviar; devuelve { campo: "mensaje" }
function validar(v) {
  const e = {};
  if (!v.nombre.trim()) e.nombre = "El nombre es obligatorio.";
  else if (!SOLO_LETRAS.test(v.nombre.trim())) e.nombre = "El nombre solo puede contener letras.";
  if (!v.apellidos.trim()) e.apellidos = "Los apellidos son obligatorios.";
  else if (!SOLO_LETRAS.test(v.apellidos.trim())) e.apellidos = "Los apellidos solo pueden contener letras.";
  if (!v.correo.trim()) e.correo = "El correo es obligatorio.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.correo.trim())) e.correo = "Escribe un correo válido, por ejemplo nombre@correo.com.";
  const digitos = v.telefono.replace(/\D/g, "");
  if (!v.telefono.trim()) e.telefono = "El teléfono es obligatorio.";
  else if (!/^[\d\s()+-]+$/.test(v.telefono) || digitos.length < 10 || digitos.length > 15) e.telefono = "Escribe un teléfono de 10 a 15 dígitos.";
  if (!v.password) e.password = "La contraseña es obligatoria.";
  else if (v.password.length < 8 || v.password.length > 72) e.password = "La contraseña debe tener entre 8 y 72 caracteres.";
  else if (!/[A-Za-zÁ-ÿ]/.test(v.password) || !/\d/.test(v.password)) e.password = "La contraseña debe incluir al menos una letra y un número.";
  if (!v.confirmar) e.confirmar = "Confirma tu contraseña.";
  else if (v.confirmar !== v.password) e.confirmar = "Las contraseñas no coinciden.";
  return e;
}

export default function RegistroCliente() {
  const [message, setMessage] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [v, setV] = useState({ nombre: "", apellidos: "", correo: "", telefono: "", direccion: "", password: "", confirmar: "" });
  const [errores, setErrores] = useState({});
  const { crearCuenta } = useAuth();
  const navigate = useNavigate();
  const cambiar = (campo) => (event) => {
    setV((actual) => ({ ...actual, [campo]: event.target.value }));
    if (errores[campo]) setErrores((actual) => ({ ...actual, [campo]: undefined }));
  };
  const error = (campo) => errores[campo] && <small className="field-error" role="alert">{errores[campo]}</small>;

  async function handleSubmit(event) {
    event.preventDefault();
    const encontrados = validar(v);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) { setMessage("Revisa los campos marcados antes de continuar."); return; }
    setEnviando(true);
    setMessage("");
    try {
      await crearCuenta({
        nombre: v.nombre.trim(),
        apellidos: v.apellidos.trim(),
        correo: v.correo.trim(),
        telefono: v.telefono.trim(),
        direccion: v.direccion.trim() || null,
        password: v.password,
      });
      navigate("/login", { replace: true, state: { registroExitoso: true, correo: v.correo.trim() } });
    } catch (e) {
      const campos = e.detalles ? Object.values(e.detalles).join(" · ") : "";
      setMessage(campos || e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <Link className="auth-brand" to="/login"><span><PawPrint size={20} /></span>Veterinaria</Link>
        <div className="auth-story-copy">
          <p>EL CUIDADO QUE MERECEN</p>
          <h1>Un lugar especial para cada historia.</h1>
          <span>Tu familia y tus mascotas, siempre cerca de su clínica.</span>
        </div>
        <Heart className="auth-heart" size={86} />
      </section>
      <section className="auth-content">
        <form className="auth-card auth-card-register" noValidate onSubmit={handleSubmit}>
          <p className="section-kicker">CREA TU CUENTA</p>
          <h2>Registro de cliente</h2>
          <p className="auth-description">Registra tus datos para comenzar.</p>
          <div className="auth-two-columns">
            <label>Nombre<input autoComplete="given-name" maxLength={80} onChange={cambiar("nombre")} placeholder="Nombre" value={v.nombre} />{error("nombre")}</label>
            <label>Apellidos<input autoComplete="family-name" maxLength={100} onChange={cambiar("apellidos")} placeholder="Apellidos" value={v.apellidos} />{error("apellidos")}</label>
          </div>
          <label>Correo electrónico<input autoComplete="email" maxLength={120} onChange={cambiar("correo")} placeholder="nombre@correo.com" type="email" value={v.correo} />{error("correo")}</label>
          <label>Teléfono<input autoComplete="tel" maxLength={20} onChange={cambiar("telefono")} placeholder="55 1234 5678" type="tel" value={v.telefono} />{error("telefono")}</label>
          <label>Dirección (opcional)<input autoComplete="street-address" maxLength={255} onChange={cambiar("direccion")} placeholder="Calle, número y colonia" value={v.direccion} /></label>
          <label>Contraseña<input autoComplete="new-password" maxLength={72} onChange={cambiar("password")} placeholder="8 a 72 caracteres, con letra y número" type="password" value={v.password} />{error("password")}</label>
          <label>Confirmar contraseña<input autoComplete="new-password" maxLength={72} onChange={cambiar("confirmar")} placeholder="Repite tu contraseña" type="password" value={v.confirmar} />{error("confirmar")}</label>
          <button className="primary-button auth-submit" disabled={enviando} type="submit">{enviando ? "Creando…" : "Crear cuenta"}</button>
          {message && <DemoNotice>{message}</DemoNotice>}
          <p className="auth-switch">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
        </form>
        <p className="auth-security">Acceso seguro · Veterinaria</p>
      </section>
    </main>
  );
}
