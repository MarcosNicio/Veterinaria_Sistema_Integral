import { useState } from 'react'
import { FileText, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import { useStore } from '../store'
import type { Cliente, Especie, Mascota } from '../types'
import { Button, Card, Empty, Field, Modal, PageHeader, inputCls , etiqueta } from '../../shared/ui'
import { textoError } from '../../shared/api'

function ClienteModal({ cliente, onClose }: { cliente?: Cliente; onClose: () => void }) {
  const { guardarCliente, guardarMascota, mascotas } = useStore()
  const [f, setF] = useState({ nombre: cliente?.nombre ?? '', telefono: cliente?.telefono ?? '', email: cliente?.email ?? '', responsivaUrl: cliente?.responsivaUrl ?? '' })
  const [resp, setResp] = useState(cliente?.responsables ?? [])
  const [mascs, setMascs] = useState<{ nombre: string; especie: Especie; raza: string; pesoKg: string; edad: string; sexo: 'MACHO' | 'HEMBRA' }[]>([])
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const existentes = mascotas.filter((m) => m.idCliente === cliente?.id)
  const valido = f.nombre.trim() && f.telefono.trim()

  async function guardar() {
    setGuardando(true); setError('')
    try {
    const id = await guardarCliente({ id: cliente?.id, nombre: f.nombre, telefono: f.telefono, email: f.email, idUsuario: cliente?.idUsuario ?? null, responsivaUrl: f.responsivaUrl || undefined, responsables: resp })
    for (const m of mascs.filter((x) => x.nombre.trim())) await guardarMascota({ idCliente: id, nombre: m.nombre, especie: m.especie, raza: m.raza || 'Mestizo', pesoKg: Number(m.pesoKg) || 0, edad: m.edad || '—', sexo: m.sexo })
    onClose()
    } catch (e) { setError(textoError(e)) } finally { setGuardando(false) }
  }

  return (
    <Modal title={cliente ? 'Editar cliente' : 'Alta de cliente presencial'} onClose={onClose} wide>
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Nombre completo"><input className={inputCls} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} /></Field>
          <Field label="Teléfono"><input className={inputCls} value={f.telefono} onChange={(e) => setF({ ...f, telefono: e.target.value })} /></Field>
          <Field label="Correo electrónico"><input type="email" className={inputCls} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="Carta responsiva (enlace)">
            <input type="file" accept=".pdf,image/*" className={`${inputCls} file:mr-3 file:rounded file:border-0 file:bg-brand-50 file:px-2 file:py-1 file:text-brand-700`} onChange={(e) => e.target.files?.[0] && setF({ ...f, responsivaUrl: e.target.files[0].name })} />
            {f.responsivaUrl && <span className="mt-1 block text-xs text-slate-500">Cargada: {f.responsivaUrl}</span>}
          </Field>
        </div>
        {!cliente && <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">Se registrará como cliente presencial (sin cuenta web: <code>id_usuario = NULL</code>).</p>}

        <section>
          <div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold">Contactos de emergencia / responsables extra</h3><Button variant="secondary" className="!py-1" onClick={() => setResp([...resp, { id: Date.now(), nombre: '', parentesco: '', telefono: '' }])}><Plus size={16} /> Añadir</Button></div>
          {resp.map((r, i) => (
            <div key={r.id} className="mb-2 flex gap-2">
              <input className={inputCls} placeholder="Nombre" value={r.nombre} onChange={(e) => setResp(resp.map((x, j) => (j === i ? { ...x, nombre: e.target.value } : x)))} />
              <input className={inputCls} placeholder="Parentesco" value={r.parentesco} onChange={(e) => setResp(resp.map((x, j) => (j === i ? { ...x, parentesco: e.target.value } : x)))} />
              <input className={inputCls} placeholder="Teléfono" value={r.telefono} onChange={(e) => setResp(resp.map((x, j) => (j === i ? { ...x, telefono: e.target.value } : x)))} />
              <button onClick={() => setResp(resp.filter((_, j) => j !== i))} className="text-red-500"><Trash2 size={16} /></button>
            </div>
          ))}
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold">Mascotas</h3><Button variant="secondary" className="!py-1" onClick={() => setMascs([...mascs, { nombre: '', especie: 'Perro', sexo: 'MACHO', raza: '', pesoKg: '', edad: '' }])}><Plus size={16} /> Vincular mascota</Button></div>
          {existentes.length > 0 && <p className="mb-2 text-xs text-slate-500">Registradas: {existentes.map((m) => m.nombre).join(', ')}</p>}
          {mascs.map((m, i) => (
            <div key={i} className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-6">
              <input className={`${inputCls} col-span-2`} placeholder="Nombre" value={m.nombre} onChange={(e) => setMascs(mascs.map((x, j) => (j === i ? { ...x, nombre: e.target.value } : x)))} />
              <select className={inputCls} value={m.especie} onChange={(e) => setMascs(mascs.map((x, j) => (j === i ? { ...x, especie: e.target.value as Especie } : x)))}>{['Perro', 'Gato', 'Otra'].map((x) => <option key={x} value={x}>{etiqueta(x)}</option>)}</select>
              <input className={inputCls} placeholder="Raza" value={m.raza} onChange={(e) => setMascs(mascs.map((x, j) => (j === i ? { ...x, raza: e.target.value } : x)))} />
              <input className={inputCls} type="number" placeholder="Kg" value={m.pesoKg} onChange={(e) => setMascs(mascs.map((x, j) => (j === i ? { ...x, pesoKg: e.target.value } : x)))} />
              <input className={inputCls} placeholder="Edad" value={m.edad} onChange={(e) => setMascs(mascs.map((x, j) => (j === i ? { ...x, edad: e.target.value } : x)))} />
            </div>
          ))}
        </section>
      </div>
      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      <div className="mt-6 flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button disabled={!valido || guardando} onClick={guardar}>Guardar</Button></div>
    </Modal>
  )
}

function MascotaModal({ mascota, onClose }: { mascota: Mascota; onClose: () => void }) {
  const { guardarMascota } = useStore()
  const [m, setM] = useState({ nombre: mascota.nombre, raza: mascota.raza, pesoKg: String(mascota.pesoKg), edad: mascota.edad })
  return (
    <Modal title={`Editar mascota · ${mascota.nombre}`} onClose={onClose}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Nombre"><input className={inputCls} value={m.nombre} onChange={(e) => setM({ ...m, nombre: e.target.value })} /></Field>
        <Field label="Raza"><input className={inputCls} value={m.raza} onChange={(e) => setM({ ...m, raza: e.target.value })} /></Field>
        <Field label="Peso (kg)"><input type="number" className={inputCls} value={m.pesoKg} onChange={(e) => setM({ ...m, pesoKg: e.target.value })} /></Field>
        <Field label="Edad"><input className={inputCls} value={m.edad} onChange={(e) => setM({ ...m, edad: e.target.value })} /></Field>
      </div>
      <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button onClick={async () => { await guardarMascota({ ...mascota, nombre: m.nombre, raza: m.raza, pesoKg: Number(m.pesoKg), edad: m.edad }); onClose() }}>Guardar</Button></div>
    </Modal>
  )
}

export default function Clientes() {
  const { clientes, mascotas } = useStore()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<number | null>(null)
  const [modal, setModal] = useState<{ cliente?: Cliente } | null>(null)
  const [editMasc, setEditMasc] = useState<Mascota | null>(null)

  const lista = clientes.filter((c) => {
    const txt = (c.nombre + c.telefono + c.email + mascotas.filter((m) => m.idCliente === c.id).map((m) => m.nombre).join(' ')).toLowerCase()
    return txt.includes(q.toLowerCase())
  })
  const cliente = clientes.find((c) => c.id === sel)

  return (
    <>
      <PageHeader title="Clientes y Mascotas" subtitle="Directorio administrativo · sin acceso a datos clínicos" actions={<Button onClick={() => setModal({})}><Plus size={16} /> Nuevo cliente</Button>} />
      <p className="mb-4 flex items-center gap-2 rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-800"><ShieldCheck size={16} /> Por privacidad clínica, este rol solo ve datos de contacto y perfil básico: no se muestran consultas, antecedentes ni recetas.</p>
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <input className={`${inputCls} mb-3`} placeholder="Buscar cliente, teléfono o mascota…" value={q} onChange={(e) => setQ(e.target.value)} />
          <ul className="divide-y">
            {lista.length === 0 && <Empty>Sin resultados.</Empty>}
            {lista.map((c) => (
              <li key={c.id}>
                <button onClick={() => setSel(c.id)} className={`w-full px-2 py-3 text-left text-sm hover:bg-slate-50 ${sel === c.id ? 'bg-brand-50' : ''}`}>
                  <b>{c.nombre}</b>
                  {c.idUsuario === null && <span className="ml-2 rounded bg-slate-100 px-1.5 text-[10px] text-slate-500">presencial</span>}
                  <span className="block text-xs text-slate-500">{c.telefono} · {mascotas.filter((m) => m.idCliente === c.id).map((m) => m.nombre).join(', ') || 'sin mascotas'}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
        <div className="lg:col-span-3">
          {!cliente ? <Card><Empty>Selecciona un cliente para ver su ficha.</Empty></Card> : (
            <div className="space-y-4">
              <Card title={cliente.nombre} action={<Button variant="secondary" className="!py-1" onClick={() => setModal({ cliente })}><Pencil size={16} /> Editar</Button>}>
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div><dt className="text-xs text-slate-500">Teléfono</dt><dd>{cliente.telefono}</dd></div>
                  <div><dt className="text-xs text-slate-500">Correo</dt><dd>{cliente.email || '—'}</dd></div>
                  <div><dt className="text-xs text-slate-500">Cuenta web</dt><dd>{cliente.idUsuario ? 'Sí' : 'No (cliente presencial)'}</dd></div>
                  <div><dt className="text-xs text-slate-500">Carta responsiva</dt><dd className="flex items-center gap-1">{cliente.responsivaUrl ? <><FileText size={16} /> {cliente.responsivaUrl}</> : <span className="text-amber-600">Pendiente</span>}</dd></div>
                </dl>
              </Card>
              <Card title="Contactos de emergencia">
                {cliente.responsables.length === 0 ? <p className="text-sm text-slate-400">Sin responsables extra.</p> : (
                  <ul className="divide-y text-sm">{cliente.responsables.map((r) => <li key={r.id} className="py-2"><b>{r.nombre}</b> <span className="text-slate-500">({r.parentesco})</span> · {r.telefono}</li>)}</ul>
                )}
              </Card>
              <Card title="Mascotas">
                <ul className="divide-y text-sm">
                  {mascotas.filter((m) => m.idCliente === cliente.id).map((m) => (
                    <li key={m.id} className="flex items-center justify-between py-2"><span><b>{m.nombre}</b> · {m.especie} · {m.raza} · {m.pesoKg} kg · {m.edad}</span><button onClick={() => setEditMasc(m)} className="text-brand-600"><Pencil size={16} /></button></li>
                  ))}
                </ul>
              </Card>
            </div>
          )}
        </div>
      </div>
      {modal && <ClienteModal cliente={modal.cliente} onClose={() => setModal(null)} />}
      {editMasc && <MascotaModal mascota={editMasc} onClose={() => setEditMasc(null)} />}
    </>
  )
}
