import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Info, Pencil, Plus, Power, Trash2 } from 'lucide-react'
import { useAdmin } from '../store'
import type { Categoria, Servicio } from '../types'
import { Button, Card, Confirm, Empty, Field, Modal, PageHeader, Pill, Table, Tabs, inputCls, money , etiqueta } from '../../shared/ui'
import { useToast } from '../../shared/toast'

const ESPECIES = ['Perro', 'Gato', 'Ave', 'Conejo', 'Otro']
const AVISO_PRECIOS = 'Los nuevos precios aplicarán solo a futuras citas y órdenes; los recibos históricos ya emitidos no cambian (snapshots en ORDEN_DETALLES).'

function CategoriaModal({ cat, onClose }: { cat?: Categoria; onClose: () => void }) {
  const { saveCategoria } = useAdmin()
  const toast = useToast()
  const [f, setF] = useState({ nombre: cat?.nombre ?? '', descripcion: cat?.descripcion ?? '', activo: cat?.activo ?? true })
  return (
    <Modal title={cat ? 'Editar categoría' : 'Nueva categoría'} onClose={onClose}>
      <div className="space-y-3">
        <Field label="Nombre"><input className={inputCls} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} /></Field>
        <Field label="Descripción"><textarea className={inputCls} rows={3} value={f.descripcion} onChange={(e) => setF({ ...f, descripcion: e.target.value })} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.activo} onChange={(e) => setF({ ...f, activo: e.target.checked })} /> Activa</label>
      </div>
      <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button disabled={!f.nombre.trim()} onClick={() => { saveCategoria({ id: cat?.id, ...f }); toast('Categoría guardada.'); onClose() }}>Guardar</Button></div>
    </Modal>
  )
}

function ServicioModal({ servicio, onClose }: { servicio?: Servicio; onClose: () => void }) {
  const { categorias, tipos, saveServicio } = useAdmin()
  const toast = useToast()
  const [f, setF] = useState({
    nombre: servicio?.nombre ?? '', idCategoria: servicio?.idCategoria ?? categorias[0].id, idTipo: servicio?.idTipo ?? tipos[0].id,
    duracion: String(servicio?.duracion ?? 30), precioBase: String(servicio?.precioBase ?? ''), descripcion: servicio?.descripcion ?? '', activo: servicio?.activo ?? true,
  })
  const valido = f.nombre.trim() && Number(f.duracion) > 0 && Number(f.precioBase) >= 0 && f.precioBase !== ''
  return (
    <Modal title={servicio ? 'Editar servicio' : 'Nuevo servicio'} onClose={onClose} wide>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Nombre"><input className={inputCls} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} /></Field></div>
        <Field label="Categoría"><select className={inputCls} value={f.idCategoria} onChange={(e) => setF({ ...f, idCategoria: Number(e.target.value) })}>{categorias.filter((c) => c.activo || c.id === f.idCategoria).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></Field>
        <Field label="Tipo de consultorio requerido"><select className={inputCls} value={f.idTipo} onChange={(e) => setF({ ...f, idTipo: Number(e.target.value) })}>{tipos.filter((t) => t.activo || t.id === f.idTipo).map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}</select></Field>
        <Field label="Duración (minutos)"><input type="number" min="5" step="5" className={inputCls} value={f.duracion} onChange={(e) => setF({ ...f, duracion: e.target.value })} /></Field>
        <Field label="Precio base (MXN)"><input type="number" min="0" step="0.01" className={inputCls} value={f.precioBase} onChange={(e) => setF({ ...f, precioBase: e.target.value })} /></Field>
        <div className="sm:col-span-2"><Field label="Descripción"><textarea className={inputCls} rows={2} value={f.descripcion} onChange={(e) => setF({ ...f, descripcion: e.target.value })} /></Field></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.activo} onChange={(e) => setF({ ...f, activo: e.target.checked })} /> Servicio activo</label>
      </div>
      {servicio && <p className="mt-3 flex gap-2 rounded-lg bg-sky-50 p-3 text-xs text-sky-800"><Info size={14} className="mt-0.5 shrink-0" />{AVISO_PRECIOS}</p>}
      <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button disabled={!valido} onClick={() => { saveServicio({ id: servicio?.id, ...f, duracion: Number(f.duracion), precioBase: Number(f.precioBase) }); toast('Servicio guardado.'); onClose() }}>Guardar</Button></div>
    </Modal>
  )
}

interface Fila { especie: string; pesoMin: string; pesoMax: string; precio: string }

function TarifasModal({ servicio, onClose }: { servicio: Servicio; onClose: () => void }) {
  const { tarifas, saveTarifas } = useAdmin()
  const toast = useToast()
  const [filas, setFilas] = useState<Fila[]>(() => tarifas.filter((t) => t.idServicio === servicio.id).map((t) => ({ especie: t.especie, pesoMin: String(t.pesoMin), pesoMax: String(t.pesoMax), precio: String(t.precio) })))
  const upd = (i: number, c: Partial<Fila>) => setFilas(filas.map((f, j) => (j === i ? { ...f, ...c } : f)))

  const errorFila = (i: number): string | null => {
    const f = filas[i]
    const min = Number(f.pesoMin), max = Number(f.pesoMax), precio = Number(f.precio)
    if (f.pesoMin === '' || f.pesoMax === '' || f.precio === '') return 'Completa todos los campos.'
    if (!(min < max)) return 'peso mínimo debe ser menor al máximo.'
    if (precio <= 0) return 'El precio debe ser mayor a 0.'
    const traslape = filas.findIndex((o, j) => j !== i && o.especie === f.especie && o.pesoMin !== '' && o.pesoMax !== '' && min < Number(o.pesoMax) && Number(o.pesoMin) < max)
    if (traslape >= 0) return `Se traslapa con la regla #${traslape + 1} de ${f.especie}.`
    return null
  }
  const hayErrores = filas.some((_, i) => errorFila(i))

  return (
    <Modal title={`Matriz de tarifas · ${servicio.nombre}`} onClose={onClose} wide>
      <p className="mb-3 text-sm text-slate-600">Precio base de respaldo: <b>{money(servicio.precioBase)}</b>. Se usa cuando no existe una regla para la especie y peso de la mascota.</p>
      <div className="space-y-2">
        {filas.length === 0 && <Empty>Sin reglas: todas las mascotas pagan el precio base.</Empty>}
        {filas.map((f, i) => {
          const err = errorFila(i)
          return (
            <div key={i} className={`rounded-lg border p-2 ${err ? 'border-red-300 bg-red-50/40' : 'border-slate-200'}`}>
              <div className="grid grid-cols-[28px_1fr_1fr_1fr_1fr_28px] items-center gap-2">
                <span className="text-xs text-slate-400">#{i + 1}</span>
                <select className={inputCls} value={f.especie} onChange={(e) => upd(i, { especie: e.target.value })}>{ESPECIES.map((x) => <option key={x} value={x}>{etiqueta(x)}</option>)}</select>
                <input type="number" min="0" step="0.01" className={inputCls} placeholder="Peso mín. kg" value={f.pesoMin} onChange={(e) => upd(i, { pesoMin: e.target.value })} />
                <input type="number" min="0" step="0.01" className={inputCls} placeholder="Peso máx. kg" value={f.pesoMax} onChange={(e) => upd(i, { pesoMax: e.target.value })} />
                <input type="number" min="0" step="0.01" className={inputCls} placeholder="Precio" value={f.precio} onChange={(e) => upd(i, { precio: e.target.value })} />
                <button onClick={() => setFilas(filas.filter((_, j) => j !== i))} className="text-red-500" aria-label="Quitar regla"><Trash2 size={15} /></button>
              </div>
              {err && <p className="mt-1 pl-9 text-xs text-red-600">{err}</p>}
            </div>
          )
        })}
      </div>
      <Button variant="secondary" className="mt-3" onClick={() => setFilas([...filas, { especie: 'Perro', pesoMin: '', pesoMax: '', precio: '' }])}><Plus size={14} /> Agregar regla</Button>
      <p className="mt-4 flex gap-2 rounded-lg bg-sky-50 p-3 text-xs text-sky-800"><Info size={14} className="mt-0.5 shrink-0" />{AVISO_PRECIOS}</p>
      <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button disabled={hayErrores} onClick={() => { saveTarifas(servicio.id, filas.map((f) => ({ especie: f.especie, pesoMin: Number(f.pesoMin), pesoMax: Number(f.pesoMax), precio: Number(f.precio) }))); toast('Tarifas guardadas.'); onClose() }}>Guardar tarifas</Button></div>
    </Modal>
  )
}

export default function Servicios() {
  const { categorias, servicios, tipos, tarifas, toggleCategoria, toggleServicio } = useAdmin()
  const toast = useToast()
  const [params] = useSearchParams()
  const [tab, setTab] = useState<'servicios' | 'categorias'>('servicios')
  const [q, setQ] = useState(params.get('q') ?? '')
  const [cat, setCat] = useState('')
  const [modalCat, setModalCat] = useState<{ c?: Categoria } | null>(null)
  const [modalSvc, setModalSvc] = useState<{ s?: Servicio } | null>(null)
  const [tarifasDe, setTarifasDe] = useState<Servicio | null>(null)
  const [baja, setBaja] = useState<{ tipo: 'cat' | 'svc'; id: number; nombre: string } | null>(null)

  const lista = servicios.filter((s) => (!cat || s.idCategoria === Number(cat)) && s.nombre.toLowerCase().includes(q.toLowerCase()))

  return (
    <>
      <PageHeader title="Servicios y Tarifas" subtitle="Categorías, catálogo de servicios y reglas de precio por especie y peso" actions={tab === 'servicios' ? <Button onClick={() => setModalSvc({})}><Plus size={16} /> Nuevo servicio</Button> : <Button onClick={() => setModalCat({})}><Plus size={16} /> Nueva categoría</Button>} />
      <Tabs tabs={[{ id: 'servicios', label: 'Servicios' }, { id: 'categorias', label: 'Categorías' }]} value={tab} onChange={setTab} />
      {tab === 'servicios' ? (
        <>
          <Card className="mb-4"><div className="grid gap-3 md:grid-cols-2"><input className={inputCls} placeholder="Buscar servicio…" value={q} onChange={(e) => setQ(e.target.value)} /><select className={inputCls} value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Todas las categorías</option>{categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></div></Card>
          <Card>
            {lista.length === 0 ? <Empty>Sin servicios.</Empty> : (
              <Table head={['Servicio', 'Categoría', 'Consultorio', 'Duración', 'Precio base', 'Reglas', 'Estado', '']}>
                {lista.map((s) => (
                  <tr key={s.id} className={s.activo ? '' : 'text-slate-400'}>
                    <td className="px-3 py-3 font-medium">{s.nombre}<span className="block text-xs font-normal text-slate-400">{s.descripcion}</span></td>
                    <td className="px-3 py-3">{categorias.find((c) => c.id === s.idCategoria)?.nombre}</td>
                    <td className="px-3 py-3">{tipos.find((t) => t.id === s.idTipo)?.nombre}</td>
                    <td className="px-3 py-3">{s.duracion} min</td>
                    <td className="px-3 py-3">{money(s.precioBase)}</td>
                    <td className="px-3 py-3"><button className="text-brand-600 hover:underline" onClick={() => setTarifasDe(s)}>{tarifas.filter((t) => t.idServicio === s.id).length} tarifa(s)</button></td>
                    <td className="px-3 py-3"><Pill tone={s.activo ? 'green' : 'slate'}>{s.activo ? 'Activo' : 'Inactivo'}</Pill></td>
                    <td className="px-3 py-3"><div className="flex justify-end gap-1">
                      <Button variant="secondary" className="!px-2 !py-1" onClick={() => setTarifasDe(s)}>Tarifas</Button>
                      <Button variant="secondary" className="!px-2 !py-1" onClick={() => setModalSvc({ s })}><Pencil size={13} /></Button>
                      {s.activo ? <Button variant="danger" className="!px-2 !py-1" onClick={() => setBaja({ tipo: 'svc', id: s.id, nombre: s.nombre })}><Power size={13} /></Button> : <Button variant="secondary" className="!px-2 !py-1" onClick={() => { toggleServicio(s.id); toast('Servicio reactivado.') }}>Reactivar</Button>}
                    </div></td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
        </>
      ) : (
        <Card>
          <Table head={['Categoría', 'Descripción', 'Servicios', 'Estado', '']}>
            {categorias.map((c) => (
              <tr key={c.id} className={c.activo ? '' : 'text-slate-400'}>
                <td className="px-3 py-3 font-medium">{c.nombre}</td>
                <td className="px-3 py-3">{c.descripcion}</td>
                <td className="px-3 py-3">{servicios.filter((s) => s.idCategoria === c.id).length}</td>
                <td className="px-3 py-3"><Pill tone={c.activo ? 'green' : 'slate'}>{c.activo ? 'Activa' : 'Inactiva'}</Pill></td>
                <td className="px-3 py-3"><div className="flex justify-end gap-1">
                  <Button variant="secondary" className="!px-2 !py-1" onClick={() => setModalCat({ c })}><Pencil size={13} /> Editar</Button>
                  {c.activo ? <Button variant="danger" className="!px-2 !py-1" onClick={() => setBaja({ tipo: 'cat', id: c.id, nombre: c.nombre })}><Power size={13} /> Dar de baja</Button> : <Button variant="secondary" className="!px-2 !py-1" onClick={() => { toggleCategoria(c.id); toast('Categoría reactivada.') }}>Reactivar</Button>}
                </div></td>
              </tr>
            ))}
          </Table>
        </Card>
      )}
      {modalCat && <CategoriaModal cat={modalCat.c} onClose={() => setModalCat(null)} />}
      {modalSvc && <ServicioModal servicio={modalSvc.s} onClose={() => setModalSvc(null)} />}
      {tarifasDe && <TarifasModal servicio={tarifasDe} onClose={() => setTarifasDe(null)} />}
      {baja && <Confirm title="Dar de baja" danger confirmText="Dar de baja" onConfirm={() => { (baja.tipo === 'cat' ? toggleCategoria : toggleServicio)(baja.id); toast('Registro desactivado.') }} onClose={() => setBaja(null)}><b>{baja.nombre}</b> quedará inactivo (no se elimina) para conservar la integridad de citas y recibos pasados.</Confirm>}
    </>
  )
}
