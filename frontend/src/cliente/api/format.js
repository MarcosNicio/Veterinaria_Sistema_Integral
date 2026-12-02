// Utilidades de formato compartidas por las vistas del portal.
export const moneda = (n) =>
  Number(n ?? 0).toLocaleString("es-MX", { style: "currency", currency: "MXN" });

export const fechaCorta = (iso) =>
  iso ? new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" }).replace(/\./g, "") : "—";

export const horaCorta = (iso) =>
  iso ? new Date(iso).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }) : "—";

export const fechaHora = (iso) => (iso ? `${fechaCorta(iso)} · ${horaCorta(iso)}` : "—");

export const hoyISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// "3 años", "5 meses" o "No registrada" a partir de fechaNacimiento (puede ser null)
export function edadTexto(fechaNacimiento) {
  if (!fechaNacimiento) return "No registrada";
  const nac = new Date(`${fechaNacimiento}T12:00:00`);
  const hoy = new Date();
  let meses = (hoy.getFullYear() - nac.getFullYear()) * 12 + hoy.getMonth() - nac.getMonth();
  if (hoy.getDate() < nac.getDate()) meses -= 1;
  if (meses < 12) return `${Math.max(meses, 0)} ${meses === 1 ? "mes" : "meses"}`;
  const anios = Math.floor(meses / 12);
  return `${anios} ${anios === 1 ? "año" : "años"}`;
}

export const pesoTexto = (kg) => (kg == null ? "No registrado" : `${kg} kg`);
export const folio = (prefijo, id, digitos = 4) => `${prefijo}-${String(id).padStart(digitos, "0")}`;

export function formatoTelefono(telefono) {
  if (!telefono || telefono === "—") return "Sin teléfono";
  const digitos = String(telefono).replace(/\D/g, "");
  if (digitos.length === 10) return `${digitos.slice(0, 2)} ${digitos.slice(2, 6)} ${digitos.slice(6)}`;
  if (digitos.length === 12 && digitos.startsWith("52")) {
    return `+52 ${digitos.slice(2, 4)} ${digitos.slice(4, 8)} ${digitos.slice(8)}`;
  }
  return String(telefono).trim();
}

export const ESTADOS_CITA_ACTIVOS = ["PENDIENTE", "EN_SALA_ESPERA", "EN_ATENCION"];
export const ESTADOS_CITA_HISTORICOS = ["COMPLETADA", "CANCELADA", "NO_SHOW"];

// Mensajes de error de validación del backend (campo -> mensaje) como texto
export const textoError = (error) =>
  error?.detalles ? Object.values(error.detalles).join(" · ") : error?.message ?? "Ocurrió un error inesperado";
