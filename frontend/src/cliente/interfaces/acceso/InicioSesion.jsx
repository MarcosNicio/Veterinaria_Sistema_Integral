import { useEffect, useState } from "react";
import { Heart, PawPrint } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { DemoNotice } from "../../components/InterfazUI.jsx";
import { rutaInicioPorRol, useAuth } from "../../auth/AuthContext.jsx";
import "./acceso.css";

export default function InicioSesion() {
  const [message, setMessage] = useState("");
  const [enviando, setEnviando] = useState(false);
  const { usuario, cargando, iniciarSesion } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const registroExitoso = Boolean(location.state?.registroExitoso);

  // Un solo login para todos los roles: el personal (caja/admin) vive en la otra mitad de la app, se entra recargando.
  function entrar(rol) {
    if (rol === "CAJERO" || rol === "ADMIN") window.location.replace(rutaInicioPorRol(rol));
    else navigate(rutaInicioPorRol(rol), { replace: true });
  }

  useEffect(() => { if (!cargando && usuario) entrar(usuario.rol); }, [cargando, usuario]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setEnviando(true);
    setMessage("");
    try {
      const me = await iniciarSesion(form.get("correo").trim(), form.get("password"));
      entrar(me.rol);
    } catch (error) {
      setMessage(error.status === 401 ? "Correo o contraseña incorrectos." : error.message);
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
          <h1>Cuidamos de quienes hacen tu vida mejor.</h1>
          <span>Atención, salud y cariño para cada mascota.</span>
        </div>
        <Heart className="auth-heart" size={86} />
      </section>
      <section className="auth-content">
        <form className="auth-card" onSubmit={handleSubmit}>
          <p className="section-kicker">PORTAL DE VETERINARIA</p>
          <h2>Bienvenido</h2>
          <p className="auth-description">Accede al espacio de cuidado de tus mascotas.</p>
          <label>Correo electrónico<input autoComplete="email" name="correo" maxLength={120} placeholder="nombre@correo.com" required type="email" /></label>
          <label>Contraseña<input autoComplete="current-password" name="password" placeholder="Ingresa tu contraseña" required type="password" /></label>
          <p className="auth-forgot">¿Olvidaste tu contraseña? Solicita apoyo en recepción o con el administrador.</p>
          <button className="primary-button auth-submit" disabled={enviando} type="submit">{enviando ? "Entrando…" : "Iniciar sesión"}</button>
          {registroExitoso && !message && <p className="auth-success" role="status">Registro exitoso. Ya puedes iniciar sesión con tu correo y contraseña.</p>}
          {message && <DemoNotice>{message}</DemoNotice>}
          <p className="auth-switch">¿Aún no tienes cuenta? <Link to="/registro">Crear cuenta</Link></p>
        </form>
        <p className="auth-security">Acceso seguro · Veterinaria</p>
      </section>
    </main>
  );
}
