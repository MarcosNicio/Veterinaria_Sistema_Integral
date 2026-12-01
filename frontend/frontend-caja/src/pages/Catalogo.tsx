import { useState } from 'react'
import { useStore } from '../store'
import { servicios, tarifas } from '../data/mock'
import { Card, PageHeader, Table, Tabs, inputCls, money } from '../components/ui'

export default function Catalogo() {
  const { productos } = useStore()
  const [tab, setTab] = useState<'servicios' | 'tienda'>('servicios')
  const [q, setQ] = useState('')
  const cats = [...new Set(servicios.map((s) => s.categoria))]

  return (
    <>
      <PageHeader title="Catálogo y Precios" subtitle="Consulta de solo lectura para cotizaciones en mostrador" />
      <Tabs tabs={[{ id: 'servicios', label: 'Servicios y tarifas' }, { id: 'tienda', label: 'Productos de tienda' }]} value={tab} onChange={setTab} />
      <input className={`${inputCls} mb-4 max-w-sm`} placeholder="Buscar…" value={q} onChange={(e) => setQ(e.target.value)} />
      {tab === 'servicios' ? (
        <div className="space-y-4">
          {cats.map((cat) => {
            const items = servicios.filter((s) => s.categoria === cat && s.nombre.toLowerCase().includes(q.toLowerCase()))
            if (!items.length) return null
            return (
              <Card key={cat} title={cat}>
                <Table head={['Servicio', 'Duración', 'Precio base', 'Tarifas por especie / peso']}>
                  {items.map((s) => (
                    <tr key={s.id}>
                      <td className="px-3 py-3 font-medium">{s.nombre}</td>
                      <td className="px-3 py-3">{s.duracionMin} min</td>
                      <td className="px-3 py-3">{money(s.precioBase)}</td>
                      <td className="px-3 py-3">
                        {tarifas.filter((t) => t.idServicio === s.id).length === 0 ? <span className="text-slate-400">Tarifa única</span> : (
                          <ul className="space-y-0.5 text-xs">{tarifas.filter((t) => t.idServicio === s.id).map((t, i) => <li key={i}>{t.especie} · {t.pesoMin >= 1 ? Math.ceil(t.pesoMin) : 0}–{t.pesoMax} kg → <b>{money(t.precio)}</b></li>)}</ul>
                        )}
                      </td>
                    </tr>
                  ))}
                </Table>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card>
          <Table head={['SKU', 'Producto', 'Precio unitario', 'Stock']}>
            {productos.filter((p) => (p.nombre + p.sku).toLowerCase().includes(q.toLowerCase())).map((p) => (
              <tr key={p.id}>
                <td className="px-3 py-3 font-mono text-xs">{p.sku}</td>
                <td className="px-3 py-3">{p.nombre}</td>
                <td className="px-3 py-3">{money(p.precioUnitario)}</td>
                <td className="px-3 py-3"><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${p.stock === 0 ? 'bg-red-100 text-red-700' : p.stock <= 3 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{p.stock === 0 ? 'Agotado' : `${p.stock} en stock`}</span></td>
              </tr>
            ))}
          </Table>
        </Card>
      )}
    </>
  )
}
