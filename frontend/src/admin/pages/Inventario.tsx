import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, Lock, Pencil, PackagePlus, Plus, Power } from 'lucide-react'
import { useAdmin } from '../store'
import { useAuth } from '../../shared/auth'
import type { Producto, TipoMov, TipoProducto } from '../types'
import { descargarCSV, fmtFechaHora } from '../util'
import { Button, Card, Confirm, Empty, Field, Modal, PageHeader, Pager, Pill, Table, Tabs, inputCls, money , etiqueta } from '../../shared/ui'
import { useToast } from '../../shared/toast'

const TIPOS: TipoProducto[] = ['MEDICAMENTO', 'INSUMO_CLINICO', 'TIENDA']
const movTone = { ENTRADA: 'green', SALIDA_CONSULTA: 'violet', SALIDA_VENTA: 'sky', AJUSTE: 'amber' } as const

function ProductoModal({ producto, onClose }: { producto?: Producto; onClose: () => void }) {
  const { productos, saveProducto } = useAdmin()
  const toast = useToast()
  const [f, setF] = useState({ sku: producto?.sku ?? '', nombre: producto?.nombre ?? '', tipo: (producto?.tipo ?? 'TIENDA') as TipoProducto, unidad: producto?.unidad ?? 'pieza', precio: String(producto?.precio ?? ''), stockMinimo: String(producto?.stockMinimo ?? 0), activo: producto?.activo ?? true })
  const skuDuplicado = productos.some((p) => p.sku.toLowerCase() === f.sku.trim().toLowerCase() && p.id !== producto?.id)
  // Stock mínimo coherente: entero entre 0 y 10 000 (el backend aplica el mismo tope) y no absurdamente mayor al stock actual
  const minimo = Number(f.stockMinimo)
  const stockAct = producto?.stockActual ?? 0
  const errorMin = f.stockMinimo === '' || !Number.isInteger(minimo) || minimo < 0 ? 'El stock mínimo debe ser un entero de 0 o más.'
    : minimo > 10000 ? 'El stock mínimo no puede ser mayor a 10 000 unidades.'
    : stockAct > 0 && minimo > stockAct * 20 ? `El stock mínimo (${minimo}) es desproporcionado frente al stock actual (${stockAct}) y generaría falsas alertas de stock bajo.`
    : ''
  const stockMinOk = !errorMin
  const valido = f.sku.trim() && f.nombre.trim() && f.unidad.trim() && f.precio !== '' && Number(f.precio) >= 0 && stockMinOk && !skuDuplicado
  return (
    <Modal title={producto ? 'Editar producto' : 'Nuevo producto'} onClose={onClose} wide>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="SKU (único)"><input className={inputCls} value={f.sku} onChange={(e) => setF({ ...f, sku: e.target.value })} /></Field>
        <Field label="Tipo"><select className={inputCls} value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value as TipoProducto })}>{TIPOS.map((t) => <option key={t} value={t}>{etiqueta(t)}</option>)}</select></Field>
        <div className="sm:col-span-2"><Field label="Nombre"><input className={inputCls} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} /></Field></div>
        <Field label="Unidad de medida"><input className={inputCls} value={f.unidad} onChange={(e) => setF({ ...f, unidad: e.target.value })} /></Field>
        <Field label="Precio unitario (MXN)"><input type="number" min="0" step="0.01" className={inputCls} value={f.precio} onChange={(e) => setF({ ...f, precio: e.target.value })} /></Field>
        <Field label="Stock mínimo"><input type="number" min="0" max="10000" step="1" className={inputCls} value={f.stockMinimo} onChange={(e) => setF({ ...f, stockMinimo: e.target.value })} />{errorMin && <span className="mt-1 block text-xs text-red-600" role="alert">{errorMin}</span>}</Field>
        <Field label="Stock actual">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-500"><Lock size={16} /> {producto ? producto.stockActual : 0} · solo vía Ajuste (inventario físico)</div>
        </Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.activo} onChange={(e) => setF({ ...f, activo: e.target.checked })} /> Producto activo</label>
      </div>
      {skuDuplicado && <p className="mt-2 text-xs text-red-600">Ya existe un producto con ese SKU.</p>}
      {producto && <p className="mt-3 rounded-lg bg-sky-50 p-3 text-xs text-sky-800">Un cambio de precio aplica solo a futuras órdenes; los recibos históricos conservan su precio congelado.</p>}
      <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button disabled={!valido} onClick={() => { saveProducto({ id: producto?.id, sku: f.sku.trim(), nombre: f.nombre, tipo: f.tipo, unidad: f.unidad, precio: Number(f.precio), stockMinimo: Number(f.stockMinimo), activo: f.activo }); toast('Producto guardado.'); onClose() }}>Guardar</Button></div>
    </Modal>
  )
}

function MovimientoModal({ producto, onClose }: { producto: Producto; onClose: () => void }) {
  const { registrarMovimiento } = useAdmin()
  const toast = useToast()
  const [sentido, setSentido] = useState<'ENTRADA' | 'SALIDA'>('ENTRADA')
  const [cantidad, setCantidad] = useState('')
  const [ref, setRef] = useState('')
  const n = Number(cantidad)
  const valida = Number.isInteger(n) && n > 0
  const delta = valida ? (sentido === 'ENTRADA' ? n : -n) : 0
  const resultante = producto.stockActual + delta
  const errores: string[] = []
  if (!valida) errores.push('Captura una cantidad entera mayor a cero.')
  if (resultante < 0) errores.push('La salida dejaría el stock en negativo.')
  if (!ref.trim()) errores.push('El motivo o referencia (conteo, merma, factura) es obligatorio.')
  return (
    <Modal title={`Ajuste (inventario físico) · ${producto.nombre}`} onClose={onClose}>
      <div className="space-y-3">
        <Field label="Tipo de ajuste">
          <select className={inputCls} value={sentido} onChange={(e) => setSentido(e.target.value as 'ENTRADA' | 'SALIDA')}>
            <option value="ENTRADA">Entrada (suma al stock)</option>
            <option value="SALIDA">Salida (resta del stock)</option>
          </select>
        </Field>
        <Field label={`Cantidad (${producto.unidad})`}><input type="number" min="1" step="1" className={inputCls} value={cantidad} onChange={(e) => setCantidad(e.target.value)} /></Field>
        <Field label="Motivo o referencia"><input className={inputCls} placeholder="Conteo físico, merma, factura, lote…" value={ref} onChange={(e) => setRef(e.target.value)} /></Field>
        <p className="rounded-lg bg-slate-50 p-3 text-sm">Stock actual <b>{producto.stockActual}</b> → resultante <b className={resultante < 0 ? 'text-red-600' : 'text-emerald-600'}>{resultante}</b></p>
        <p className="text-xs text-slate-500">Se registrará en el Kardex como ajuste, con tu usuario y la fecha actual.</p>
      </div>
      {errores.length > 0 && cantidad !== '' && <ul className="mt-3 list-disc pl-5 text-xs text-red-600">{errores.map((e) => <li key={e}>{e}</li>)}</ul>}
      <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button disabled={errores.length > 0} onClick={() => { registrarMovimiento({ idProducto: producto.id, tipo: 'AJUSTE', cantidad: delta, referencia: ref }); toast('Ajuste registrado en el Kardex.'); onClose() }}>Registrar</Button></div>
    </Modal>
  )
}

function Kardex() {
  const { movimientos, productos, usuarios } = useAdmin()
  const [prod, setProd] = useState('')
  const [tipo, setTipo] = useState('')
  const [usr, setUsr] = useState('')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [page, setPage] = useState(1)
  const lista = useMemo(() => movimientos
    .filter((m) => (!prod || m.idProducto === Number(prod)) && (!tipo || m.tipo === tipo) && (!usr || m.idUsuario === Number(usr)) && (!desde || m.fecha.slice(0, 10) >= desde) && (!hasta || m.fecha.slice(0, 10) <= hasta))
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id), [movimientos, prod, tipo, usr, desde, hasta])
  const PS = 10
  const pages = Math.max(1, Math.ceil(lista.length / PS))
  const nombreP = (id: number) => productos.find((p) => p.id === id)
  // m.idUsuario es el id de la cuenta (usuario), no el del personal; el admin no tiene ficha de personal.
  const yo = useAuth().usuario
  const nombreU = (id: number) => { const u = usuarios.find((x) => x.idUsuario === id); return u ? `${u.nombre} ${u.apellidos}` : yo?.idUsuario === id ? `Administrador (${yo.correo})` : id === 1 ? 'Administrador' : `Usuario #${id}` }
  return (
    <>
      <Card className="mb-4">
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
          <select className={inputCls} value={prod} onChange={(e) => { setProd(e.target.value); setPage(1) }}><option value="">Todos los productos</option>{productos.map((p) => <option key={p.id} value={p.id}>{p.sku} · {p.nombre}</option>)}</select>
          <select className={inputCls} value={tipo} onChange={(e) => { setTipo(e.target.value); setPage(1) }}><option value="">Todos los tipos</option><option>ENTRADA</option><option value="SALIDA_CONSULTA">SALIDA CONSULTA</option><option value="SALIDA_VENTA">SALIDA VENTA</option><option>AJUSTE</option></select>
          <select className={inputCls} value={usr} onChange={(e) => { setUsr(e.target.value); setPage(1) }}><option value="">Todos los usuarios</option>{usuarios.filter((u) => u.rol !== 'CLIENTE').map((u) => <option key={u.id} value={u.idUsuario}>{u.nombre} {u.apellidos}</option>)}</select>
          <input type="date" className={inputCls} value={desde} onChange={(e) => { setDesde(e.target.value); setPage(1) }} aria-label="Desde" />
          <input type="date" className={inputCls} value={hasta} onChange={(e) => { setHasta(e.target.value); setPage(1) }} aria-label="Hasta" />
        </div>
        <div className="mt-3 flex justify-between text-xs text-slate-500"><span>{lista.length} movimiento(s)</span><button className="flex items-center gap-1 text-brand-600 hover:underline" onClick={() => descargarCSV('kardex.csv', [['Fecha', 'SKU', 'Producto', 'Tipo', 'Cantidad', 'Referencia', 'Usuario'], ...lista.map((m) => [m.fecha, nombreP(m.idProducto)?.sku ?? '', nombreP(m.idProducto)?.nombre ?? '', m.tipo, m.cantidad, m.referencia, nombreU(m.idUsuario)])])}><Download size={16} /> Exportar CSV</button></div>
      </Card>
      <Card>
        {lista.length === 0 ? <Empty>Sin movimientos con esos filtros.</Empty> : (
          <Table head={['Fecha', 'Producto', 'Tipo', 'Cantidad', 'Referencia de origen', 'Responsable']}>
            {lista.slice((page - 1) * PS, page * PS).map((m) => (
              <tr key={m.id}>
                <td className="px-3 py-2.5 text-slate-500">{fmtFechaHora(m.fecha)}</td>
                <td className="px-3 py-2.5 font-medium">{nombreP(m.idProducto)?.nombre}<span className="block font-mono text-xs font-normal text-slate-400">{nombreP(m.idProducto)?.sku}</span></td>
                <td className="px-3 py-2.5"><Pill tone={movTone[m.tipo as TipoMov]}>{etiqueta(m.tipo)}</Pill></td>
                <td className={`px-3 py-2.5 font-semibold ${m.cantidad > 0 ? 'text-emerald-600' : 'text-red-600'}`}>{m.cantidad > 0 ? `+${m.cantidad}` : m.cantidad}</td>
                <td className="px-3 py-2.5">{m.referencia}</td>
                <td className="px-3 py-2.5">{nombreU(m.idUsuario)}</td>
              </tr>
            ))}
          </Table>
        )}
        <Pager page={page} pages={pages} onChange={setPage} />
      </Card>
    </>
  )
}

export default function Inventario() {
  const { productos, toggleProducto } = useAdmin()
  const toast = useToast()
  const [params] = useSearchParams()
  const [tab, setTab] = useState<'productos' | 'kardex'>('productos')
  const [q, setQ] = useState(params.get('q') ?? '')
  const [tipo, setTipo] = useState('')
  const [estado, setEstado] = useState('')
  const [bajo, setBajo] = useState(params.get('bajo') === '1')
  const [modal, setModal] = useState<{ p?: Producto } | null>(null)
  const [mov, setMov] = useState<Producto | null>(null)
  const [baja, setBaja] = useState<Producto | null>(null)

  const lista = productos
    .filter((p) => (!tipo || p.tipo === tipo) && (!estado || String(p.activo) === estado) && (!bajo || p.stockActual <= p.stockMinimo))
    .filter((p) => `${p.sku} ${p.nombre}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <>
      <PageHeader title="Inventario (Kardex)" subtitle="Maestro de productos y bitácora auditable de movimientos" actions={tab === 'productos' ? <Button onClick={() => setModal({})}><Plus size={16} /> Nuevo producto</Button> : undefined} />
      <Tabs tabs={[{ id: 'productos', label: 'Productos' }, { id: 'kardex', label: 'Bitácora de movimientos (Kardex)' }]} value={tab} onChange={setTab} />
      {tab === 'kardex' ? <Kardex /> : (
        <>
          <Card className="mb-4">
            <div className="grid items-center gap-3 md:grid-cols-4">
              <input className={inputCls} placeholder="Buscar por SKU o nombre…" value={q} onChange={(e) => setQ(e.target.value)} />
              <select className={inputCls} value={tipo} onChange={(e) => setTipo(e.target.value)}><option value="">Todos los tipos</option>{TIPOS.map((t) => <option key={t} value={t}>{etiqueta(t)}</option>)}</select>
              <select className={inputCls} value={estado} onChange={(e) => setEstado(e.target.value)}><option value="">Activos e inactivos</option><option value="true">Solo activos</option><option value="false">Solo inactivos</option></select>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={bajo} onChange={(e) => setBajo(e.target.checked)} /> Solo bajo stock</label>
            </div>
          </Card>
          <Card>
            {lista.length === 0 ? <Empty>Sin productos con esos filtros.</Empty> : (
              <Table head={['SKU', 'Producto', 'Tipo', 'Unidad', 'Precio', 'Existencias', 'Estado', '']}>
                {lista.map((p) => {
                  const bajoStock = p.stockActual <= p.stockMinimo
                  return (
                    <tr key={p.id} className={p.activo ? '' : 'text-slate-400'}>
                      <td className="px-3 py-3 font-mono text-xs">{p.sku}</td>
                      <td className="px-3 py-3 font-medium">{p.nombre}</td>
                      <td className="px-3 py-3 text-xs">{etiqueta(p.tipo)}</td>
                      <td className="px-3 py-3">{p.unidad}</td>
                      <td className="px-3 py-3">{money(p.precio)}</td>
                      <td className="px-3 py-3"><Pill tone={p.stockActual === 0 ? 'red' : bajoStock ? 'amber' : 'green'}>{p.stockActual}</Pill><span className="ml-1 text-xs text-slate-400">mín. {p.stockMinimo}</span></td>
                      <td className="px-3 py-3"><Pill tone={p.activo ? 'green' : 'slate'}>{p.activo ? 'Activo' : 'Inactivo'}</Pill></td>
                      <td className="px-3 py-3"><div className="flex justify-end gap-1">
                        <Button variant="secondary" className="!px-2 !py-1" onClick={() => setMov(p)}><PackagePlus size={16} /> Ajuste (inventario físico)</Button>
                        <Button variant="secondary" className="!px-2 !py-1" onClick={() => setModal({ p })}><Pencil size={16} /></Button>
                        {p.activo ? <Button variant="danger" className="!px-2 !py-1" onClick={() => setBaja(p)}><Power size={16} /></Button> : <Button variant="secondary" className="!px-2 !py-1" onClick={() => { toggleProducto(p.id); toast('Producto reactivado.') }}>Reactivar</Button>}
                      </div></td>
                    </tr>
                  )
                })}
              </Table>
            )}
          </Card>
        </>
      )}
      {modal && <ProductoModal producto={modal.p} onClose={() => setModal(null)} />}
      {mov && <MovimientoModal producto={mov} onClose={() => setMov(null)} />}
      {baja && <Confirm title="Dar de baja producto" danger confirmText="Dar de baja" onConfirm={() => { toggleProducto(baja.id); toast('Producto desactivado.') }} onClose={() => setBaja(null)}><b>{baja.nombre}</b> quedará inactivo; el Kardex y los recibos pasados se conservan.</Confirm>}
    </>
  )
}
