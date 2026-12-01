import { useMemo, useState } from 'react'
import { Download, Sparkles } from 'lucide-react'
import { useAdmin } from '../store'
import { totalOrden } from '../types'
import { descargarCSV } from '../util'
import { Button, Card, Kpi, PageHeader, Tabs, inputCls, money } from '../../shared/ui'

function Barras({ datos, formato = (n: number) => String(n), color = 'bg-brand-500' }: { datos: { label: string; valor: number }[]; formato?: (n: number) => string; color?: string }) {
  const max = Math.max(1, ...datos.map((d) => d.valor))
  return (
    <ul className="space-y-2.5">
      {datos.map((d) => (
        <li key={d.label} className="text-sm">
          <div className="mb-1 flex justify-between gap-2"><span className="truncate">{d.label}</span><b>{formato(d.valor)}</b></div>
          <div className="h-2 rounded bg-slate-100"><div className={`h-2 rounded ${color}`} style={{ width: `${(d.valor / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}

export default function Reportes() {
  const { ordenes, citas, servicios, usuarios, movimientos, productos } = useAdmin()
  const [tab, setTab] = useState<'fin' | 'op' | 'inv'>('fin')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const enRango = (iso: string) => (!desde || iso.slice(0, 10) >= desde) && (!hasta || iso.slice(0, 10) <= hasta)

  const pagadas = useMemo(() => ordenes.filter((o) => o.estado === 'PAGADA' && enRango(o.fecha)), [ordenes, desde, hasta]) // eslint-disable-line react-hooks/exhaustive-deps
  const ingresos = pagadas.reduce((s, o) => s + totalOrden(o), 0)
  const porMetodo = ['EFECTIVO', 'TARJETA', 'TRANSFERENCIA'].map((m) => ({ label: m, valor: pagadas.flatMap((o) => o.pagos).filter((p) => p.metodo === m).reduce((s, p) => s + p.monto, 0) }))
  const mensual = useMemo(() => {
    const base = [41800, 46250, 44900, 52300, 57400]
    const meses = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() - (5 - i)); return d.toLocaleDateString('es-MX', { month: 'short' }) })
    return meses.map((label, i) => ({ label, valor: i < 5 ? base[i] : ordenes.filter((o) => o.estado === 'PAGADA').reduce((s, o) => s + totalOrden(o), 0) + 38000 }))
  }, [ordenes])

  const citasR = citas.filter((c) => enRango(c.inicio))
  const demanda = servicios.map((s) => ({ label: s.nombre, valor: citasR.filter((c) => c.idServicio === s.id && c.estado !== 'CANCELADA').length })).filter((x) => x.valor > 0).sort((a, b) => b.valor - a.valor)
  const productividad = usuarios.filter((u) => u.rol === 'VETERINARIO').map((u) => ({ label: `${u.nombre} ${u.apellidos}`, valor: citasR.filter((c) => c.idVet === u.id && c.estado === 'FINALIZADA').length }))
  const tasaCanc = citasR.length ? (citasR.filter((c) => c.estado === 'CANCELADA').length / citasR.length) * 100 : 0

  const consumo = productos.map((p) => ({ label: p.nombre, valor: Math.abs(movimientos.filter((m) => m.idProducto === p.id && (m.tipo === 'SALIDA_CONSULTA' || m.tipo === 'SALIDA_VENTA') && enRango(m.fecha)).reduce((s, m) => s + m.cantidad, 0)) })).filter((x) => x.valor > 0).sort((a, b) => b.valor - a.valor).slice(0, 8)

  const exportar = () => {
    if (tab === 'fin') descargarCSV('reporte-financiero.csv', [['Método', 'Monto'], ...porMetodo.map((m) => [m.label, m.valor])])
    else if (tab === 'op') descargarCSV('reporte-operativo.csv', [['Servicio', 'Citas'], ...demanda.map((d) => [d.label, d.valor])])
    else descargarCSV('reporte-inventario.csv', [['Producto', 'Unidades consumidas'], ...consumo.map((d) => [d.label, d.valor])])
  }

  return (
    <>
      <PageHeader title="Reportes y Analítica" subtitle="Tablero ejecutivo construido sobre los snapshots y la auditoría de la Fase 1" actions={<Button variant="secondary" onClick={exportar}><Download size={15} /> Exportar CSV</Button>} />
      <p className="mb-4 flex items-center gap-2 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-sm text-violet-800"><Sparkles size={15} /> <b>Fase 2 — Proyectado.</b> Vista de referencia con datos de ejemplo; el módulo definitivo se conectará al Módulo 11 del backend.</p>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">Desde <input type="date" className={`${inputCls} !w-auto`} value={desde} onChange={(e) => setDesde(e.target.value)} /></label>
        <label className="flex items-center gap-2 text-sm">Hasta <input type="date" className={`${inputCls} !w-auto`} value={hasta} onChange={(e) => setHasta(e.target.value)} /></label>
        {(desde || hasta) && <button className="text-xs text-brand-600 underline" onClick={() => { setDesde(''); setHasta('') }}>Limpiar rango</button>}
      </div>
      <Tabs tabs={[{ id: 'fin', label: 'Financiero' }, { id: 'op', label: 'Operativo y clínico' }, { id: 'inv', label: 'Inventario' }]} value={tab} onChange={setTab} />
      {tab === 'fin' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Kpi label="Ingresos del periodo" value={money(ingresos)} tone="green" hint={`${pagadas.length} órdenes pagadas`} />
            <Kpi label="Ticket promedio" value={money(pagadas.length ? ingresos / pagadas.length : 0)} />
            <Kpi label="Órdenes canceladas" value={ordenes.filter((o) => o.estado === 'CANCELADA' && enRango(o.fecha)).length} />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Ingresos mensuales (últimos 6 meses)"><Barras datos={mensual} formato={money} /></Card>
            <Card title="Desglose por método de pago"><Barras datos={porMetodo} formato={money} color="bg-sky-500" /></Card>
          </div>
        </div>
      )}
      {tab === 'op' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Kpi label="Citas del periodo" value={citasR.length} />
            <Kpi label="Tasa de cancelación" value={`${tasaCanc.toFixed(1)}%`} tone={tasaCanc > 15 ? 'red' : 'slate'} />
            <Kpi label="Finalizadas" value={citasR.filter((c) => c.estado === 'FINALIZADA').length} tone="green" />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Servicios más demandados"><Barras datos={demanda} color="bg-violet-500" /></Card>
            <Card title="Productividad por veterinario (consultas finalizadas)"><Barras datos={productividad} color="bg-emerald-500" /></Card>
          </div>
        </div>
      )}
      {tab === 'inv' && (
        <Card title="Rotación: medicamentos e insumos más consumidos (unidades)"><Barras datos={consumo} color="bg-amber-500" /></Card>
      )}
    </>
  )
}
