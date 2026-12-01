// Utilidades de fecha compartidas por las pantallas del veterinario.
export function dateOffset(days = 0) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function dateLabel(date, options = { day: "numeric", month: "short", year: "numeric" }) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("es-MX", options);
}
