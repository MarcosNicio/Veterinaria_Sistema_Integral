import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, guardarToken, obtenerToken, registrarAlExpirarSesion } from "../api/client.js";

const AuthContext = createContext(null);

// Ruta de inicio según el rol que devuelve /api/auth/me
export function rutaInicioPorRol(rol) {
  switch (rol) {
    case "CLIENTE": return "/cliente/inicio";
    case "VETERINARIO": return "/veterinario/inicio";
    case "CAJERO": return "/caja/inicio";
    case "ADMIN": return "/admin/inicio";
    default: return "/login";
  }
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null); // respuesta de /api/auth/me
  const [cargando, setCargando] = useState(Boolean(obtenerToken()));

  const cerrarSesion = useCallback(() => {
    guardarToken(null);
    setUsuario(null);
  }, []);

  const cargarPerfil = useCallback(async () => {
    const me = await api("/api/auth/me");
    setUsuario(me);
    return me;
  }, []);

  useEffect(() => {
    registrarAlExpirarSesion(cerrarSesion);
    if (!obtenerToken()) return;
    cargarPerfil().catch(cerrarSesion).finally(() => setCargando(false));
  }, [cargarPerfil, cerrarSesion]);

  const iniciarSesion = useCallback(async (correo, password) => {
    const auth = await api("/api/auth/login", { method: "POST", body: { correo, password } });
    guardarToken(auth.token);
    return cargarPerfil();
  }, [cargarPerfil]);

  const registrar = useCallback(async (datos) => {
    const res = await api("/api/auth/registro", { method: "POST", body: datos });
    guardarToken(res.token);
    return cargarPerfil();
  }, [cargarPerfil]);

  // Crea la cuenta SIN iniciar sesión: el cliente vuelve al login con un aviso de registro exitoso
  const crearCuenta = useCallback((datos) => api("/api/auth/registro", { method: "POST", body: datos }), []);

  const valor = useMemo(
    () => ({ usuario, cargando, iniciarSesion, registrar, crearCuenta, cerrarSesion, recargarPerfil: cargarPerfil }),
    [usuario, cargando, iniciarSesion, registrar, crearCuenta, cerrarSesion, cargarPerfil],
  );
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
