import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { urlArchivo } from "../api/client.js";

export function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <p className="section-kicker">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatusBadge({ status }) {
  const normalized = status?.toUpperCase() ?? "PENDIENTE";
  const className = normalized.includes("COMPLET") || normalized === "PAGADA" || normalized === "ACTIVA" || normalized === "DISPONIBLE" || normalized === "ESTABLE" || normalized === "AL DÍA" || normalized === "AL_DIA"
    ? "status-success"
    : normalized.includes("ATENCION") || normalized.includes("SALA")
      ? "status-progress"
      : normalized === "CANCELADA" || normalized === "INACTIVA" || normalized === "NO_SHOW"
        ? "status-muted"
        : "status-pending";

  const etiquetas = { NO_SHOW: "NO ASISTIÓ", PENDIENTE_COBRO: "PENDIENTE", AL_DIA: "AL DÍA", PROXIMA: "PRÓXIMA" };
  return <span className={`status-badge ${className}`}>{etiquetas[normalized] ?? normalized.replaceAll("_", " ")}</span>;
}

export function Panel({ title, action, children, className = "" }) {
  return (
    <section className={`ui-panel ${className}`}>
      {(title || action) && (
        <div className="ui-panel-heading">
          {title && <h2>{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function TextLink({ to, children }) {
  return <Link className="text-link" to={to}>{children}<ArrowRight size={16} /></Link>;
}

const ESPECIES = {
  perro: { emoji: "🐶", color: "lavender" },
  gato: { emoji: "🐱", color: "peach" },
};

// Muestra la foto de la mascota si existe; si no, un emoji/color según la especie.
export function PetAvatar({ pet, size = "normal" }) {
  const defecto = ESPECIES[pet.especie?.toLowerCase()] ?? { emoji: "🐾", color: "mint" };
  const foto = urlArchivo(pet.fotoUrl);
  return (
    <span className={`ui-pet-avatar ${defecto.color} ${size === "small" ? "ui-pet-avatar-small" : ""}`} role="img" aria-label={pet.especie}>
      {foto ? <img alt={pet.nombre ?? pet.especie} src={foto} style={{ width: "100%", height: "100%", borderRadius: "inherit", objectFit: "cover" }} /> : defecto.emoji}
    </span>
  );
}

export function DemoNotice({ children }) {
  return <p className="demo-notice" role="status">{children}</p>;
}

// Ventana emergente (modal) reutilizable del portal del cliente
export function Modal({ title, onClose, children, wide = false, cerrarConFondo = true }) {
  useEffect(() => {
    const alTeclear = (e) => { if (e.key === "Escape") onClose?.(); };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [onClose]);
  return (
    <div className="client-modal-backdrop" onClick={cerrarConFondo ? onClose : undefined} role="presentation">
      <div aria-modal="true" aria-label={title} className={`client-modal ${wide ? "client-modal-wide" : ""}`} onClick={(e) => e.stopPropagation()} role="dialog">
        <header className="client-modal-header">
          <h2>{title}</h2>
          {onClose && <button aria-label="Cerrar" className="client-modal-close" onClick={onClose} type="button">×</button>}
        </header>
        <div className="client-modal-body">{children}</div>
      </div>
    </div>
  );
}

// Selector de paginado (10 / 20 / 50) con navegación entre páginas
export const OPCIONES_PAGINADO = [10, 20, 50];
export function Paginador({ total, pagina, porPagina, onPagina, onPorPagina }) {
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  const desde = total === 0 ? 0 : (pagina - 1) * porPagina + 1;
  const hasta = Math.min(total, pagina * porPagina);
  return (
    <div className="client-pager">
      <label>Mostrar
        <select aria-label="Elementos por página" onChange={(e) => onPorPagina(Number(e.target.value))} value={porPagina}>
          {OPCIONES_PAGINADO.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <span>{desde}–{hasta} de {total}</span>
      <div>
        <button aria-label="Página anterior" disabled={pagina <= 1} onClick={() => onPagina(pagina - 1)} type="button">‹</button>
        <strong>{pagina} / {paginas}</strong>
        <button aria-label="Página siguiente" disabled={pagina >= paginas} onClick={() => onPagina(pagina + 1)} type="button">›</button>
      </div>
    </div>
  );
}
