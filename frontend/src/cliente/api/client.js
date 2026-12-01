// Cliente HTTP del portal: agrega el JWT, serializa JSON y normaliza los errores del backend.
export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

const CLAVE_TOKEN = "veterinaria.token";

export function obtenerToken() {
  try { return localStorage.getItem(CLAVE_TOKEN); } catch { return null; }
}
export function guardarToken(token) {
  try { token ? localStorage.setItem(CLAVE_TOKEN, token) : localStorage.removeItem(CLAVE_TOKEN); } catch { /* sin almacenamiento */ }
}

export class ApiError extends Error {
  constructor(status, message, detalles) {
    super(message);
    this.status = status;
    this.detalles = detalles;
  }
}

let alExpirarSesion = () => {};
export function registrarAlExpirarSesion(fn) { alExpirarSesion = fn; }

// Convierte rutas relativas de archivos del backend (ej. /uploads/mascotas/x.jpg) en URL absolutas.
export function urlArchivo(ruta) {
  if (!ruta) return null;
  return /^https?:/i.test(ruta) ? ruta : `${API_URL}${ruta}`;
}

export async function api(ruta, { method = "GET", body, query, formData, blob } = {}) {
  const params = query
    ? "?" + new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== "")).toString()
    : "";
  const headers = {};
  const token = obtenerToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let cuerpo;
  if (formData) cuerpo = formData;
  else if (body !== undefined) { headers["Content-Type"] = "application/json"; cuerpo = JSON.stringify(body); }

  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}${params}`, { method, headers, body: cuerpo });
  } catch {
    throw new ApiError(0, "No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.");
  }

  if (respuesta.ok) {
    if (blob) return respuesta.blob();
    if (respuesta.status === 204) return null;
    const texto = await respuesta.text();
    return texto ? JSON.parse(texto) : null;
  }

  let datos = null;
  try { datos = await respuesta.json(); } catch { /* sin cuerpo */ }
  if (respuesta.status === 401 && token && !ruta.startsWith("/api/auth/login")) alExpirarSesion();
  throw new ApiError(respuesta.status, datos?.mensaje ?? datos?.message ?? `Error ${respuesta.status}`, datos?.errors);
}

// Descarga un PDF autenticado y lo abre/descarga en el navegador.
export async function descargarPdf(ruta, nombre) {
  const blob = await api(ruta, { blob: true });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
