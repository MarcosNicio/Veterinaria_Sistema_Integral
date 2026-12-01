import { useEffect, useState } from 'react'
import { Pencil, Plus, Power } from 'lucide-react'
import { useAdmin } from '../store'
import type { Consultorio, HorarioClinica, TipoConsultorio } from '../types'
import { DIAS, toMin } from '../util'
import { Button, Card, Confirm, Field, Modal, PageHeader, Pill, Switch, Table, Tabs, inputCls } from '../../shared/ui'
import { useToast } from '../../shared/toast'

function FilaHorario({ h }: { h: HorarioClinica }) {
  const { saveHorarioClinica } = useAdmin()
  const toast = useToast()
  const [d, setD] = useState(h)
  useEffect(() => setD(h), [h])
  const err = d.laborable && toMin(d.apertura) >= toMin(d.cierre) ? 'Apertura debe ser menor al cierre.' : null
  const cambio = JSON.stringify(d) !== JSON.stringify(h)
  return (
    <tr className={d.laborable ? '' : 'bg-slate-50 text-slate-400'}>
      <td className="px-3 py-2 font-medium">{DIAS[d.dia]}</td>
      <td className="px-3 py-2"><Switch checked={d.laborable} onChange={(v) => setD({ ...d, laborable: v })} label={`Laborable ${DIAS[d.dia]}`} /></td>
      <td className="px-3 py-2"><input type="time" className={`${inputCls} !w-28`} disabled={!d.laborable} value={d.apertura} onChange={(e) => setD({ ...d, apertura: e.target.value })} /></td>
      <td className="px-3 py-2"><input type="time" className={`${inputCls} !w-28`} disabled={!d.laborable} value={d.cierre} onChange={(e) => setD({ ...d, cierre: e.target.value })} /></td>
      <td className="px-3 py-2 text-xs text-red-600">{err}</td>
      <td className="px-3 py-2 text-right"><Button className="!px-2 !py-1" disabled={!cambio || !!err} onClick={() => { saveHorarioClinica(d); toast(`Horario de ${DIAS[d.dia]} actualizado.`) }}>Guardar</Button></td>
    </tr>
  )
}

function TipoModal({ tipo, onClose }: { tipo?: TipoConsultorio; onClose: () => void }) {
  const { saveTipo } = useAdmin()
  const toast = useToast()
  const [nombre, setNombre] = useState(tipo?.nombre ?? '')
  const [activo, setActivo] = useState(tipo?.activo ?? true)
  return (
    <Modal title={tipo ? 'Editar tipo de consultorio' : 'Nuevo tipo de consultorio'} onClose={onClose}>
      <div className="space-y-3"><Field label="Nombre"><input className={inputCls} value={nombre} onChange={(e) => setNombre(e.target.value)} /></Field><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} /> Activo</label></div>
      <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button disabled={!nombre.trim()} onClick={() => { saveTipo({ id: tipo?.id, nombre, activo }); toast('Tipo guardado.'); onClose() }}>Guardar</Button></div>
    </Modal>
  )
}

function ConsultorioModal({ cons, onClose }: { cons?: Consultorio; onClose: () => void }) {
  const { tipos, saveConsultorio } = useAdmin()
  const toast = useToast()
  const [f, setF] = useState({ nombre: cons?.nombre ?? '', idTipo: cons?.idTipo ?? tipos.find((t) => t.activo)?.id ?? tipos[0].id, activo: cons?.activo ?? true })
  return (
    <Modal title={cons ? 'Editar consultorio' : 'Nuevo consultorio'} onClose={onClose}>
      <div className="space-y-3">
        <Field label="Nombre de la sala"><input className={inputCls} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} /></Field>
        <Field label="Tipo"><select className={inputCls} value={f.idTipo} onChange={(e) => setF({ ...f, idTipo: Number(e.target.value) })}>{tipos.filter((t) => t.activo || t.id === f.idTipo).map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}</select></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.activo} onChange={(e) => setF({ ...f, activo: e.target.checked })} /> Activo</label>
      </div>
      <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button disabled={!f.nombre.trim()} onClick={() => { saveConsultorio({ id: cons?.id, ...f }); toast('Consultorio guardado.'); onClose() }}>Guardar</Button></div>
    </Modal>
  )
}

export default function Clinica() {
  const { horariosClinica, tipos, consultorios, toggleTipo, toggleConsultorio } = useAdmin()
  const toast = useToast()
  const [tab, setTab] = useState<'horarios' | 'tipos' | 'consultorios'>('horarios')
  const [mTipo, setMTipo] = useState<{ t?: TipoConsultorio } | null>(null)
  const [mCons, setMCons] = useState<{ c?: Consultorio } | null>(null)
  const [baja, setBaja] = useState<{ k: 'tipo' | 'cons'; id: number; nombre: string } | null>(null)

  return (
    <>
      <PageHeader title="Configuración Clínica" subtitle="Horarios generales, tipos de consultorio y salas físicas" actions={tab === 'tipos' ? <Button onClick={() => setMTipo({})}><Plus size={16} /> Nuevo tipo</Button> : tab === 'consultorios' ? <Button onClick={() => setMCons({})}><Plus size={16} /> Nuevo consultorio</Button> : undefined} />
      <Tabs tabs={[{ id: 'horarios', label: 'Horarios de la clínica' }, { id: 'tipos', label: 'Tipos de consultorio' }, { id: 'consultorios', label: 'Consultorios físicos' }]} value={tab} onChange={setTab} />
      {tab === 'horarios' && (
        <Card>
          <Table head={['Día', 'Laborable', 'Apertura', 'Cierre', '', '']}>{horariosClinica.map((h) => <FilaHorario key={h.dia} h={h} />)}</Table>
          <p className="mt-3 text-xs text-slate-500">Los turnos del personal solo pueden programarse dentro de este horario y en días laborables.</p>
        </Card>
      )}
      {tab === 'tipos' && (
        <Card>
          <Table head={['Tipo', 'Consultorios', 'Estado', '']}>
            {tipos.map((t) => (
              <tr key={t.id} className={t.activo ? '' : 'text-slate-400'}>
                <td className="px-3 py-3 font-medium">{t.nombre}</td>
                <td className="px-3 py-3">{consultorios.filter((c) => c.idTipo === t.id).length}</td>
                <td className="px-3 py-3"><Pill tone={t.activo ? 'green' : 'slate'}>{t.activo ? 'Activo' : 'Inactivo'}</Pill></td>
                <td className="px-3 py-3"><div className="flex justify-end gap-1"><Button variant="secondary" className="!px-2 !py-1" onClick={() => setMTipo({ t })}><Pencil size={13} /> Editar</Button>{t.activo ? <Button variant="danger" className="!px-2 !py-1" onClick={() => setBaja({ k: 'tipo', id: t.id, nombre: t.nombre })}><Power size={13} /> Dar de baja</Button> : <Button variant="secondary" className="!px-2 !py-1" onClick={() => { toggleTipo(t.id); toast('Tipo reactivado.') }}>Reactivar</Button>}</div></td>
              </tr>
            ))}
          </Table>
        </Card>
      )}
      {tab === 'consultorios' && (
        <Card>
          <Table head={['Sala', 'Tipo', 'Estado', '']}>
            {consultorios.map((c) => (
              <tr key={c.id} className={c.activo ? '' : 'text-slate-400'}>
                <td className="px-3 py-3 font-medium">{c.nombre}</td>
                <td className="px-3 py-3">{tipos.find((t) => t.id === c.idTipo)?.nombre}</td>
                <td className="px-3 py-3"><Pill tone={c.activo ? 'green' : 'slate'}>{c.activo ? 'Activo' : 'Inactivo'}</Pill></td>
                <td className="px-3 py-3"><div className="flex justify-end gap-1"><Button variant="secondary" className="!px-2 !py-1" onClick={() => setMCons({ c })}><Pencil size={13} /> Editar</Button>{c.activo ? <Button variant="danger" className="!px-2 !py-1" onClick={() => setBaja({ k: 'cons', id: c.id, nombre: c.nombre })}><Power size={13} /> Dar de baja</Button> : <Button variant="secondary" className="!px-2 !py-1" onClick={() => { toggleConsultorio(c.id); toast('Consultorio reactivado.') }}>Reactivar</Button>}</div></td>
              </tr>
            ))}
          </Table>
        </Card>
      )}
      {mTipo && <TipoModal tipo={mTipo.t} onClose={() => setMTipo(null)} />}
      {mCons && <ConsultorioModal cons={mCons.c} onClose={() => setMCons(null)} />}
      {baja && <Confirm title="Dar de baja" danger confirmText="Dar de baja" onConfirm={() => { (baja.k === 'tipo' ? toggleTipo : toggleConsultorio)(baja.id); toast('Registro desactivado.') }} onClose={() => setBaja(null)}><b>{baja.nombre}</b> quedará inactivo (no se elimina) para preservar las citas históricas.</Confirm>}
    </>
  )
}
