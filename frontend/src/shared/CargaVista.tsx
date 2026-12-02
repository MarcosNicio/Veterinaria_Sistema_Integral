import { useEffect, useState, type ReactNode } from 'react'

/** Indicador de carga (círculo giratorio) que no depende de ninguna hoja de estilos. */
export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <div role="status" aria-live="polite" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24, color: '#5b6b72', font: '500 13px system-ui, sans-serif' }}>
      <svg width="34" height="34" viewBox="0 0 50 50" aria-hidden="true">
        <circle cx="25" cy="25" r="20" fill="none" stroke="#d7e3e1" strokeWidth="5" />
        <circle cx="25" cy="25" r="20" fill="none" stroke="#168f8a" strokeWidth="5" strokeLinecap="round" strokeDasharray="31 95">
          <animateTransform attributeName="transform" type="rotate" from="0 25 25" to="360 25 25" dur="0.8s" repeatCount="indefinite" />
        </circle>
      </svg>
      {texto}
    </div>
  )
}

/** Muestra una transición de carga breve cada vez que cambia `clave` (p. ej. al entrar a otra vista). */
export function CargaVista({ clave, ms = 400, children }: { clave: string; ms?: number; children: ReactNode }) {
  const [cargando, setCargando] = useState(true)
  useEffect(() => {
    setCargando(true)
    const t = window.setTimeout(() => setCargando(false), ms)
    return () => window.clearTimeout(t)
  }, [clave, ms])
  return (
    <div style={{ position: 'relative', minHeight: cargando ? 240 : undefined }}>
      {/* El contenido se monta de inmediato (sus datos ya se piden); la transición solo lo oculta un instante */}
      <div style={{ opacity: cargando ? 0 : 1, transition: 'opacity .25s ease', pointerEvents: cargando ? 'none' : undefined }}>{children}</div>
      {cargando && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'start center', paddingTop: 80 }}><Cargando /></div>}
    </div>
  )
}

/** Retrasa el montaje de un formulario o ventana unos milisegundos mostrando el indicador de carga. */
export function ConCarga({ ms = 280, children }: { ms?: number; children: ReactNode }) {
  const [listo, setListo] = useState(false)
  useEffect(() => { const t = window.setTimeout(() => setListo(true), ms); return () => window.clearTimeout(t) }, [ms])
  return listo ? <>{children}</> : <Cargando />
}
