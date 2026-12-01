import { useState } from "react";
import { Heart, PawPrint } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { DemoNotice } from "../../components/InterfazUI.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";
import "./acceso.css";

export default function RegistroCliente() {
  const [message, setMessage] = useState("");
  const [enviando, setEnviando] = useState(false);
  const { registrar } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setEnviando(true);
    setMessage("");
    try {
      await registrar({
        nombre: form.get("nombre").trim(),
        apellidos: form.get("apellidos").trim(),
        correo: form.get("correo").trim(),
        telefono: form.get("telefono").trim(),
        direccion: form.get("direccion").trim() || null,
        password: form.get("password"),
      });
      navigate("/cliente/inicio", { replace: true });
    } catch (error) {
      const campos = error.detalles ? Object.values(error.detalles).join(" · ") : "";
      setMessage(campos || error.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <Link className="auth-brand" to="/login"><span><PawPrint size={21} /></span>Veterinaria</Link>
        <div className="auth-story-copy">
          <p>EL CUIDADO QUE MERECEN</p>
          <h1>Un lugar especial para cada historia.</h1>
          <span>Tu familia y tus mascotas, siempre cerca de su clínica.</span>
        </div>
        <Heart className="auth-heart" size={86} />
      </section>
      <section className="auth-content">
        <form className="auth-card auth-card-register" onSubmit={handleSubmit}>
          <p className="section-kicker">CREA TU CUENTA</p>
          <h2>Registro de cliente</h2>
          <p className="auth-description">Registra tus datos para comenzar.</p>
          <div className="auth-two-columns">
            <label>Nombre<input autoComplete="given-name" name="nombre" maxLength={80} placeholder="Nombre" required /></label>
            <label>Apellidos<input autoComplete="family-name" name="apellidos" maxLength={100} placeholder="Apellidos" required /></label>
          </div>
          <label>Correo electrónico<input autoComplete="email" name="correo" maxLength={120} placeholder="nombre@correo.com" required type="email" /></label>
          <label>Teléfono<input autoComplete="tel" name="telefono" maxLength={20} placeholder="55 1234 5678" required type="tel" /></label>
          <label>Dirección (opcional)<input autoComplete="street-address" maxLength={255} name="direccion" placeholder="Calle, número y colonia" /></label>
          <label>Contraseña<input autoComplete="new-password" name="password" placeholder="8 a 72 caracteres, con letra y número" required minLength={8} maxLength={72} pattern="(?=.*[A-Za-zÁ-ÿ])(?=.*\d).*" title="Debe incluir al menos una letra y un número" type="password" /></label>
          <button className="primary-button auth-submit" disabled={enviando} type="submit">{enviando ? "Creando…" : "Crear cuenta"}</button>
          {message && <DemoNotice>{message}</DemoNotice>}
          <p className="auth-switch">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
        </form>
        <p className="auth-security">Acceso seguro · Veterinaria</p>
      </section>
    </main>
  );
}
