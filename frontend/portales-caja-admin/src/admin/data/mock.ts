import type {
  Bloqueo, Canal, Categoria, CitaAdmin, Consultorio, EstadoCita, EstadoNotif, HorarioClinica, HorarioPersonal,
  Movimiento, NotifAdmin, OrdenAdmin, Producto, Servicio, Tarifa, TipoConsultorio, TipoMov, Usuario,
} from '../types'
import { IVA } from '../types'
import { diaOffset, p2 } from '../util'

export const ADMIN_ID = 1

export const usuariosIni: Usuario[] = [
  { id: 1, correo: 'admin@veterinaria.com', rol: 'ADMIN', activo: true, nombre: 'Administrador', apellidos: 'General', telefono: '951 000 0001' },
  { id: 2, correo: 'mariana.lopez@vetclinica.mx', rol: 'CAJERO', activo: true, nombre: 'Mariana', apellidos: 'López Cruz', telefono: '951 123 4567' },
  { id: 3, correo: 'jorge.vera@vetclinica.mx', rol: 'CAJERO', activo: false, nombre: 'Jorge', apellidos: 'Vera Pinacho', telefono: '951 123 8890' },
  { id: 10, correo: 'c.ramirez@vetclinica.mx', rol: 'VETERINARIO', activo: true, nombre: 'Carlos', apellidos: 'Ramírez Soto', telefono: '951 200 0001', cedula: '8841235', especialidades: 'Perros, Gatos' },
  { id: 11, correo: 's.hernandez@vetclinica.mx', rol: 'VETERINARIO', activo: true, nombre: 'Sofía', apellidos: 'Hernández Díaz', telefono: '951 200 0002', cedula: '9120456', especialidades: 'Perros, Gatos, Conejos' },
  { id: 12, correo: 'l.ortega@vetclinica.mx', rol: 'VETERINARIO', activo: true, nombre: 'Luis', apellidos: 'Ortega Ruiz', telefono: '951 200 0003', cedula: '10233987', especialidades: 'Perros, Gatos, Aves' },
  { id: 501, correo: 'lupe.martinez@correo.com', rol: 'CLIENTE', activo: true, nombre: 'Guadalupe', apellidos: 'Martínez Ruiz', telefono: '951 555 0101' },
  { id: 503, correo: 'anakaren.j@correo.com', rol: 'CLIENTE', activo: true, nombre: 'Ana Karen', apellidos: 'Jiménez', telefono: '951 555 0103' },
  { id: 505, correo: 'paty.vasquez@correo.com', rol: 'CLIENTE', activo: false, nombre: 'Patricia', apellidos: 'Vásquez León', telefono: '951 555 0105' },
]

export const horariosClinicaIni: HorarioClinica[] = [
  { dia: 0, apertura: '09:00', cierre: '15:00', laborable: true },
  ...[1, 2, 3, 4, 5, 6].map((dia) => ({ dia, apertura: '08:00', cierre: '19:00', laborable: true })),
]

export const horariosPersonalIni = (): HorarioPersonal[] => {
  let id = 1
  const out: HorarioPersonal[] = []
  for (const u of [10, 11, 12]) {
    for (let dia = 0; dia <= 6; dia++) {
      if (u === 12 && dia === 6) continue
      out.push({ id: id++, idUsuario: u, dia, inicio: dia === 0 ? '09:00' : '08:00', fin: dia === 0 ? '15:00' : '19:00' })
    }
  }
  for (let dia = 1; dia <= 5; dia++) out.push({ id: id++, idUsuario: 2, dia, inicio: '08:00', fin: '16:00' })
  return out
}

export const bloqueosIni = (): Bloqueo[] => [
  { id: 1, idUsuario: 12, tipo: 'PERSONAL', fecha: diaOffset(1), inicio: '14:00', fin: '15:00', motivo: 'Capacitación' },
  { id: 2, idUsuario: 11, tipo: 'CIRUGIA', fecha: diaOffset(2), inicio: '09:00', fin: '11:00', motivo: 'Cirugía programada (externa)' },
  { id: 3, idUsuario: 10, tipo: 'DIA_LIBRE', fecha: diaOffset(4), inicio: '08:00', fin: '19:00', motivo: 'Día libre' },
]

export const tiposIni: TipoConsultorio[] = [
  { id: 1, nombre: 'Consulta', activo: true },
  { id: 2, nombre: 'Cirugía', activo: true },
  { id: 3, nombre: 'Estética', activo: true },
  { id: 4, nombre: 'Hospitalización', activo: false },
]
export const consultoriosIni: Consultorio[] = [
  { id: 1, nombre: 'Consultorio 1', idTipo: 1, activo: true },
  { id: 2, nombre: 'Consultorio 2', idTipo: 1, activo: true },
  { id: 3, nombre: 'Quirófano', idTipo: 2, activo: true },
  { id: 4, nombre: 'Sala de estética', idTipo: 3, activo: true },
  { id: 5, nombre: 'Consultorio 3', idTipo: 1, activo: false },
]

export const categoriasIni: Categoria[] = [
  { id: 1, nombre: 'Consultas', descripcion: 'Consultas generales y de especialidad', activo: true },
  { id: 2, nombre: 'Prevención', descripcion: 'Vacunación y desparasitación', activo: true },
  { id: 3, nombre: 'Cirugía', descripcion: 'Procedimientos quirúrgicos y dentales', activo: true },
  { id: 4, nombre: 'Estética', descripcion: 'Baño, corte y cuidado', activo: true },
]
export const serviciosIni: Servicio[] = [
  { id: 1, idCategoria: 1, idTipo: 1, nombre: 'Consulta general', duracion: 30, precioBase: 350, descripcion: 'Revisión clínica general', activo: true },
  { id: 2, idCategoria: 2, idTipo: 1, nombre: 'Vacunación múltiple', duracion: 20, precioBase: 280, descripcion: 'Esquema de vacunación', activo: true },
  { id: 3, idCategoria: 2, idTipo: 1, nombre: 'Desparasitación', duracion: 15, precioBase: 150, descripcion: 'Interna y externa', activo: true },
  { id: 4, idCategoria: 3, idTipo: 2, nombre: 'Esterilización', duracion: 90, precioBase: 1800, descripcion: 'Ovariohisterectomía / orquiectomía', activo: true },
  { id: 5, idCategoria: 3, idTipo: 2, nombre: 'Limpieza dental', duracion: 60, precioBase: 1200, descripcion: 'Profilaxis bajo anestesia', activo: true },
  { id: 6, idCategoria: 4, idTipo: 3, nombre: 'Baño y corte', duracion: 60, precioBase: 300, descripcion: 'Baño medicado y corte', activo: true },
  { id: 7, idCategoria: 1, idTipo: 1, nombre: 'Consulta dermatológica', duracion: 40, precioBase: 500, descripcion: 'Especialidad en piel', activo: true },
  { id: 8, idCategoria: 4, idTipo: 3, nombre: 'Corte de uñas', duracion: 15, precioBase: 80, descripcion: 'Servicio express', activo: false },
]
export const tarifasIni: Tarifa[] = [
  { id: 1, idServicio: 4, especie: 'Perro', pesoMin: 0, pesoMax: 10, precio: 1800 },
  { id: 2, idServicio: 4, especie: 'Perro', pesoMin: 10.01, pesoMax: 25, precio: 2400 },
  { id: 3, idServicio: 4, especie: 'Perro', pesoMin: 25.01, pesoMax: 80, precio: 3200 },
  { id: 4, idServicio: 4, especie: 'Gato', pesoMin: 0, pesoMax: 10, precio: 1500 },
  { id: 5, idServicio: 6, especie: 'Perro', pesoMin: 0, pesoMax: 10, precio: 300 },
  { id: 6, idServicio: 6, especie: 'Perro', pesoMin: 10.01, pesoMax: 25, precio: 420 },
  { id: 7, idServicio: 6, especie: 'Perro', pesoMin: 25.01, pesoMax: 80, precio: 580 },
  { id: 8, idServicio: 3, especie: 'Perro', pesoMin: 0, pesoMax: 10, precio: 150 },
  { id: 9, idServicio: 3, especie: 'Perro', pesoMin: 10.01, pesoMax: 80, precio: 220 },
]

export const productosIni: Producto[] = [
  { id: 1, sku: 'MED-AMX-01', nombre: 'Amoxicilina 500 mg', tipo: 'MEDICAMENTO', unidad: 'tableta', precio: 12.5, stockActual: 120, stockMinimo: 40, activo: true },
  { id: 2, sku: 'MED-VAC-01', nombre: 'Vacuna polivalente canina', tipo: 'MEDICAMENTO', unidad: 'dosis', precio: 220, stockActual: 6, stockMinimo: 10, activo: true },
  { id: 3, sku: 'MED-ANT-01', nombre: 'Antibiótico inyectable', tipo: 'MEDICAMENTO', unidad: 'ampolleta', precio: 180, stockActual: 25, stockMinimo: 10, activo: true },
  { id: 4, sku: 'INS-JER-05', nombre: 'Jeringa estéril 5 ml', tipo: 'INSUMO_CLINICO', unidad: 'pieza', precio: 15, stockActual: 200, stockMinimo: 50, activo: true },
  { id: 5, sku: 'INS-GUA-01', nombre: 'Guantes de látex (caja)', tipo: 'INSUMO_CLINICO', unidad: 'caja', precio: 95, stockActual: 4, stockMinimo: 5, activo: true },
  { id: 6, sku: 'INS-ANE-01', nombre: 'Anestesia inhalada', tipo: 'INSUMO_CLINICO', unidad: 'frasco', precio: 450, stockActual: 3, stockMinimo: 2, activo: true },
  { id: 7, sku: 'TIE-ALI-15', nombre: 'Alimento premium perro adulto 15 kg', tipo: 'TIENDA', unidad: 'bulto', precio: 980, stockActual: 12, stockMinimo: 5, activo: true },
  { id: 8, sku: 'TIE-ALI-07', nombre: 'Alimento premium gato adulto 7 kg', tipo: 'TIENDA', unidad: 'bulto', precio: 640, stockActual: 9, stockMinimo: 5, activo: true },
  { id: 9, sku: 'TIE-COL-M', nombre: 'Collar ajustable mediano', tipo: 'TIENDA', unidad: 'pieza', precio: 120, stockActual: 25, stockMinimo: 8, activo: true },
  { id: 10, sku: 'TIE-CAD-01', nombre: 'Correa retráctil 5 m', tipo: 'TIENDA', unidad: 'pieza', precio: 210, stockActual: 3, stockMinimo: 4, activo: true },
  { id: 11, sku: 'TIE-PUL-02', nombre: 'Pipeta antipulgas perro mediano', tipo: 'TIENDA', unidad: 'pieza', precio: 260, stockActual: 0, stockMinimo: 5, activo: true },
  { id: 12, sku: 'TIE-JUG-01', nombre: 'Pelota de goma', tipo: 'TIENDA', unidad: 'pieza', precio: 55, stockActual: 40, stockMinimo: 10, activo: false },
]

export const movimientosIni = (): Movimiento[] => {
  const rows: [number, TipoMov, number, string, number, number][] = [
    [1, 'ENTRADA', 200, 'Factura F-2231', 1, 20],
    [2, 'ENTRADA', 30, 'Factura F-2240 · Lote L88', 1, 18],
    [7, 'ENTRADA', 20, 'Factura F-2251', 1, 15],
    [4, 'ENTRADA', 300, 'Factura F-2260', 1, 14],
    [2, 'SALIDA_CONSULTA', -8, 'Cita #2', 10, 12],
    [1, 'SALIDA_CONSULTA', -30, 'Cita #1', 10, 11],
    [7, 'SALIDA_VENTA', -4, 'Orden #90', 2, 10],
    [9, 'SALIDA_VENTA', -2, 'Orden #90', 2, 9],
    [5, 'AJUSTE', -3, 'Conteo físico: faltantes', 1, 8],
    [11, 'ENTRADA', 10, 'Factura F-2274', 1, 7],
    [11, 'SALIDA_VENTA', -10, 'Orden #85', 2, 6],
    [6, 'SALIDA_CONSULTA', -1, 'Cita #7', 11, 5],
    [10, 'SALIDA_VENTA', -3, 'Orden #91', 2, 4],
    [2, 'SALIDA_CONSULTA', -16, 'Cita #10', 12, 3],
    [3, 'SALIDA_CONSULTA', -5, 'Cita #11', 10, 2],
    [8, 'SALIDA_VENTA', -3, 'Orden #92', 2, 1],
  ]
  return rows.map(([idProducto, tipo, cantidad, referencia, idUsuario, ago], i) => ({
    id: i + 1, idProducto, tipo, cantidad, referencia, idUsuario, fecha: `${diaOffset(-ago)}T1${i % 8}:${p2((i * 7) % 60)}`,
  }))
}

const PASOS: EstadoCita[] = ['PENDIENTE', 'EN_SALA_ESPERA', 'EN_ATENCION', 'FINALIZADA']

export function seedCitasOrdenes(): { citas: CitaAdmin[]; ordenes: OrdenAdmin[] } {
  const rows: [number, string, string, string, string, number, number, number, EstadoCita][] = [
    [-2, '09:00', 'Guadalupe Martínez Ruiz', 'Max', 'Perro', 1, 10, 1, 'FINALIZADA'],
    [-2, '10:00', 'Roberto Sánchez Gil', 'Rocky', 'Perro', 2, 10, 2, 'FINALIZADA'],
    [-2, '11:00', 'Ana Karen Jiménez', 'Mía', 'Perro', 7, 12, 1, 'FINALIZADA'],
    [-2, '12:00', 'Miguel Ángel Torres', 'Simba', 'Gato', 3, 11, 2, 'CANCELADA'],
    [-1, '09:30', 'Patricia Vásquez León', 'Toby', 'Perro', 6, 11, 4, 'FINALIZADA'],
    [-1, '10:30', 'Guadalupe Martínez Ruiz', 'Luna', 'Gato', 1, 10, 1, 'FINALIZADA'],
    [-1, '12:00', 'Roberto Sánchez Gil', 'Rocky', 'Perro', 5, 11, 3, 'FINALIZADA'],
    [-1, '14:00', 'Ana Karen Jiménez', 'Mía', 'Perro', 2, 12, 2, 'CANCELADA'],
    [0, '09:00', 'Guadalupe Martínez Ruiz', 'Max', 'Perro', 1, 10, 1, 'FINALIZADA'],
    [0, '09:30', 'Roberto Sánchez Gil', 'Rocky', 'Perro', 2, 10, 2, 'FINALIZADA'],
    [0, '10:00', 'Ana Karen Jiménez', 'Mía', 'Perro', 7, 12, 2, 'EN_ATENCION'],
    [0, '10:30', 'Miguel Ángel Torres', 'Simba', 'Gato', 1, 10, 1, 'EN_SALA_ESPERA'],
    [0, '10:30', 'Patricia Vásquez León', 'Toby', 'Perro', 6, 11, 4, 'EN_SALA_ESPERA'],
    [0, '11:00', 'Guadalupe Martínez Ruiz', 'Luna', 'Gato', 3, 10, 2, 'PENDIENTE'],
    [0, '12:00', 'Roberto Sánchez Gil', 'Rocky', 'Perro', 5, 11, 3, 'PENDIENTE'],
    [0, '12:30', 'Miguel Ángel Torres', 'Simba', 'Gato', 2, 12, 1, 'PENDIENTE'],
    [0, '13:30', 'Ana Karen Jiménez', 'Mía', 'Perro', 4, 11, 3, 'PENDIENTE'],
    [0, '14:00', 'Patricia Vásquez León', 'Toby', 'Perro', 1, 10, 2, 'CANCELADA'],
    [1, '09:00', 'Guadalupe Martínez Ruiz', 'Max', 'Perro', 2, 10, 1, 'PENDIENTE'],
    [1, '10:00', 'Roberto Sánchez Gil', 'Rocky', 'Perro', 7, 12, 2, 'PENDIENTE'],
    [1, '11:00', 'Patricia Vásquez León', 'Toby', 'Perro', 6, 11, 4, 'PENDIENTE'],
    [2, '09:30', 'Miguel Ángel Torres', 'Simba', 'Gato', 1, 10, 1, 'PENDIENTE'],
    [2, '12:00', 'Ana Karen Jiménez', 'Mía', 'Perro', 4, 11, 3, 'PENDIENTE'],
  ]
  const ordenes: OrdenAdmin[] = []
  const metodos = ['EFECTIVO', 'TARJETA', 'TRANSFERENCIA']
  const citas = rows.map((r, i): CitaAdmin => {
    const [off, hora, cliente, mascota, especie, idSvc, idVet, idCons, estado] = r
    const s = serviciosIni.find((x) => x.id === idSvc)!
    const fecha = diaOffset(off)
    const id = i + 1
    const hist = estado === 'CANCELADA' ? ['PENDIENTE', 'CANCELADA'] : PASOS.slice(0, PASOS.indexOf(estado) + 1)
    const cita: CitaAdmin = {
      id, inicio: `${fecha}T${hora}`, duracion: s.duracion, cliente, mascota, especie, idServicio: idSvc, idVet, idConsultorio: idCons,
      costo: s.precioBase, estado, notas: estado === 'CANCELADA' ? 'Cancelada por el cliente.' : '',
      historial: hist.map((e, k) => ({ estado: e, fecha: k === 0 ? `${diaOffset(off - 2)}T10:00` : `${fecha}T${hora}`, por: k === 0 ? 'Sistema' : 'Recepción' })),
    }
    if (estado === 'FINALIZADA') {
      const oid = 200 + ordenes.length
      const detalles = [
        { desc: s.nombre, precio: s.precioBase, cant: 1, tipo: 'SERVICIO' },
        { desc: 'Material de curación', precio: 25, cant: 1, tipo: 'INSUMO_CLINICO' },
      ]
      const total = +(detalles.reduce((a, d) => a + d.precio * d.cant, 0) * (1 + IVA)).toFixed(2)
      const pendiente = off === 0 && mascota === 'Rocky'
      const k = ordenes.length
      const pagos = pendiente ? [] : k % 4 === 0
        ? [{ metodo: 'TARJETA', monto: +(total / 2).toFixed(2), ref: `AUT-${700000 + k}` }, { metodo: 'EFECTIVO', monto: +(total - +(total / 2).toFixed(2)).toFixed(2), ref: '' }]
        : [{ metodo: metodos[k % 3], monto: total, ref: k % 3 === 0 ? '' : `REF-${500000 + k}` }]
      ordenes.push({ id: oid, folio: pendiente ? undefined : `REC-2026-${String(oid).padStart(6, '0')}`, cliente, fecha: `${fecha}T13:00`, estado: pendiente ? 'PENDIENTE_COBRO' : 'PAGADA', idCita: id, detalles, pagos })
      cita.idOrden = oid
    }
    return cita
  })
  const ventas: [number, string, number, string, number, number][] = [
    [-1, 'Guadalupe Martínez Ruiz', 7, 'Alimento premium perro adulto 15 kg', 980, 1],
    [-1, 'Roberto Sánchez Gil', 9, 'Collar ajustable mediano', 120, 2],
    [-3, 'Miguel Ángel Torres', 10, 'Correa retráctil 5 m', 210, 1],
  ]
  ventas.forEach(([off, cliente, , desc, precio, cant], i) => {
    const oid = 190 + i
    const total = +(precio * cant * (1 + IVA)).toFixed(2)
    const cancel = i === 2
    ordenes.push({ id: oid, folio: cancel ? undefined : `REC-2026-${String(oid).padStart(6, '0')}`, cliente, fecha: `${diaOffset(off)}T16:00`, estado: cancel ? 'CANCELADA' : 'PAGADA', detalles: [{ desc, precio, cant, tipo: 'PRODUCTO_TIENDA' }], pagos: cancel ? [] : [{ metodo: 'EFECTIVO', monto: total, ref: '' }] })
  })
  return { citas, ordenes }
}

export const notifsIni = (): NotifAdmin[] => {
  const rows: [Canal, string, string, EstadoNotif, number, string?][] = [
    ['EMAIL', 'RECORDATORIO_CITA', 'lupe.martinez@correo.com', 'ENVIADA', 30],
    ['WHATSAPP', 'RECORDATORIO_CITA', '+52 951 555 0102', 'ENVIADA', 45],
    ['EMAIL', 'RECIBO_PAGO', 'roberto.sg@correo.com', 'FALLIDA', 60, 'SMTP 550: buzón no disponible'],
    ['PUSH', 'CONFIRMACION_CITA', 'anakaren.j@correo.com', 'ENVIADA', 90],
    ['IN_APP', 'ORDEN_COBRO', 'Caja', 'ENVIADA', 100],
    ['WHATSAPP', 'CITA_CANCELADA', '+52 951 555 0105', 'FALLIDA', 180, 'Número no registrado en WhatsApp'],
    ['EMAIL', 'CONFIRMACION_CITA', 'mtorres@correo.com', 'PENDIENTE', 5],
    ['PUSH', 'RECORDATORIO_CITA', 'paty.vasquez@correo.com', 'PENDIENTE', 3],
    ['IN_APP', 'CITA_CANCELADA', 'Recepción', 'ENVIADA', 240],
    ['EMAIL', 'RECORDATORIO_CITA', 'anakaren.j@correo.com', 'ENVIADA', 300],
    ['EMAIL', 'RECIBO_PAGO', 'lupe.martinez@correo.com', 'ENVIADA', 420],
    ['WHATSAPP', 'CONFIRMACION_CITA', '+52 951 555 0104', 'ENVIADA', 600],
  ]
  return rows.map(([canal, tipo, destinatario, estado, min, error], i) => ({
    id: i + 1, canal, tipo, destinatario, estado, error, fecha: new Date(Date.now() - min * 60000).toISOString(),
  }))
}
