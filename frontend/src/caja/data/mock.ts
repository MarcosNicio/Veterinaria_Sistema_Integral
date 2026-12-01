import type {
  Cita, Cliente, Consultorio, Mascota, Notificacion, Orden, Personal, Producto, Servicio, TarifaServicio,
} from '../types'

export const hoyISO = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
const ahora = (offsetMin: number) => new Date(Date.now() + offsetMin * 60000).toISOString()

export const usuarioActual: Personal = {
  id: 1, nombre: 'Mariana López Cruz', rol: 'CAJERO', telefono: '951 123 4567',
  email: 'mariana.lopez@vetclinica.mx', numEmpleado: 'EMP-0007', fechaIngreso: '2024-03-11',
}

export const veterinarios: Personal[] = [
  { id: 10, nombre: 'Dr. Carlos Ramírez', rol: 'VETERINARIO', especialidad: 'Medicina general', telefono: '951 200 0001', email: 'c.ramirez@vetclinica.mx', numEmpleado: 'EMP-0101', fechaIngreso: '2021-01-10' },
  { id: 11, nombre: 'Dra. Sofía Hernández', rol: 'VETERINARIO', especialidad: 'Cirugía', telefono: '951 200 0002', email: 's.hernandez@vetclinica.mx', numEmpleado: 'EMP-0102', fechaIngreso: '2022-05-02' },
  { id: 12, nombre: 'Dr. Luis Ortega', rol: 'VETERINARIO', especialidad: 'Dermatología', telefono: '951 200 0003', email: 'l.ortega@vetclinica.mx', numEmpleado: 'EMP-0103', fechaIngreso: '2023-08-21' },
]

export const consultorios: Consultorio[] = [
  { id: 1, nombre: 'Consultorio 1', tipo: 'Consulta general' },
  { id: 2, nombre: 'Consultorio 2', tipo: 'Consulta general' },
  { id: 3, nombre: 'Quirófano', tipo: 'Cirugía' },
  { id: 4, nombre: 'Sala de estética', tipo: 'Estética' },
]

export const servicios: Servicio[] = [
  { id: 1, nombre: 'Consulta general', categoria: 'Consultas', duracionMin: 30, precioBase: 350 },
  { id: 2, nombre: 'Vacunación múltiple', categoria: 'Prevención', duracionMin: 20, precioBase: 280 },
  { id: 3, nombre: 'Desparasitación', categoria: 'Prevención', duracionMin: 15, precioBase: 150 },
  { id: 4, nombre: 'Esterilización', categoria: 'Cirugía', duracionMin: 90, precioBase: 1800 },
  { id: 5, nombre: 'Limpieza dental', categoria: 'Cirugía', duracionMin: 60, precioBase: 1200 },
  { id: 6, nombre: 'Baño y corte', categoria: 'Estética', duracionMin: 60, precioBase: 300 },
  { id: 7, nombre: 'Consulta dermatológica', categoria: 'Consultas', duracionMin: 40, precioBase: 500 },
]

export const tarifas: TarifaServicio[] = [
  { idServicio: 4, especie: 'Perro', pesoMin: 0, pesoMax: 10, precio: 1800 },
  { idServicio: 4, especie: 'Perro', pesoMin: 10.01, pesoMax: 25, precio: 2400 },
  { idServicio: 4, especie: 'Perro', pesoMin: 25.01, pesoMax: 80, precio: 3200 },
  { idServicio: 4, especie: 'Gato', pesoMin: 0, pesoMax: 10, precio: 1500 },
  { idServicio: 6, especie: 'Perro', pesoMin: 0, pesoMax: 10, precio: 300 },
  { idServicio: 6, especie: 'Perro', pesoMin: 10.01, pesoMax: 25, precio: 420 },
  { idServicio: 6, especie: 'Perro', pesoMin: 25.01, pesoMax: 80, precio: 580 },
  { idServicio: 6, especie: 'Gato', pesoMin: 0, pesoMax: 10, precio: 350 },
  { idServicio: 3, especie: 'Perro', pesoMin: 0, pesoMax: 10, precio: 150 },
  { idServicio: 3, especie: 'Perro', pesoMin: 10.01, pesoMax: 80, precio: 220 },
  { idServicio: 5, especie: 'Perro', pesoMin: 0, pesoMax: 15, precio: 1200 },
  { idServicio: 5, especie: 'Perro', pesoMin: 15.01, pesoMax: 80, precio: 1700 },
]

export const productosIniciales: Producto[] = [
  { id: 1, sku: 'ALI-PRO-15', nombre: 'Alimento premium perro adulto 15 kg', precioUnitario: 980, stock: 12 },
  { id: 2, sku: 'ALI-GAT-07', nombre: 'Alimento premium gato adulto 7 kg', precioUnitario: 640, stock: 9 },
  { id: 3, sku: 'ACC-COL-M', nombre: 'Collar ajustable mediano', precioUnitario: 120, stock: 25 },
  { id: 4, sku: 'ACC-CAD-01', nombre: 'Correa retráctil 5 m', precioUnitario: 210, stock: 3 },
  { id: 5, sku: 'HIG-SHA-01', nombre: 'Shampoo hipoalergénico 500 ml', precioUnitario: 175, stock: 18 },
  { id: 6, sku: 'ANT-PUL-02', nombre: 'Pipeta antipulgas perro mediano', precioUnitario: 260, stock: 0 },
  { id: 7, sku: 'JUG-PEL-01', nombre: 'Pelota de goma', precioUnitario: 55, stock: 40 },
]

export const clientesIniciales: Cliente[] = [
  { id: 1, nombre: 'Guadalupe Martínez Ruiz', telefono: '951 555 0101', email: 'lupe.martinez@correo.com', idUsuario: 501, responsivaUrl: 'responsiva_guadalupe.pdf', responsables: [{ id: 1, nombre: 'Jorge Martínez', parentesco: 'Esposo', telefono: '951 555 0199' }] },
  { id: 2, nombre: 'Roberto Sánchez Gil', telefono: '951 555 0102', email: 'roberto.sg@correo.com', idUsuario: null, responsables: [] },
  { id: 3, nombre: 'Ana Karen Jiménez', telefono: '951 555 0103', email: 'anakaren.j@correo.com', idUsuario: 503, responsivaUrl: 'responsiva_ana.pdf', responsables: [] },
  { id: 4, nombre: 'Miguel Ángel Torres', telefono: '951 555 0104', email: 'mtorres@correo.com', idUsuario: null, responsables: [{ id: 2, nombre: 'Elena Torres', parentesco: 'Hermana', telefono: '951 555 0188' }] },
  { id: 5, nombre: 'Patricia Vásquez León', telefono: '951 555 0105', email: 'paty.vasquez@correo.com', idUsuario: 505, responsables: [] },
]

export const mascotasIniciales: Mascota[] = [
  { id: 1, idCliente: 1, nombre: 'Max', especie: 'Perro', raza: 'Labrador', pesoKg: 28, edad: '5 años' },
  { id: 2, idCliente: 1, nombre: 'Luna', especie: 'Gato', raza: 'Siamés', pesoKg: 4, edad: '2 años' },
  { id: 3, idCliente: 2, nombre: 'Rocky', especie: 'Perro', raza: 'Bulldog francés', pesoKg: 12, edad: '3 años' },
  { id: 4, idCliente: 3, nombre: 'Mía', especie: 'Perro', raza: 'Chihuahua', pesoKg: 3, edad: '8 meses' },
  { id: 5, idCliente: 4, nombre: 'Simba', especie: 'Gato', raza: 'Común europeo', pesoKg: 5, edad: '4 años' },
  { id: 6, idCliente: 5, nombre: 'Toby', especie: 'Perro', raza: 'Schnauzer', pesoKg: 9, edad: '6 años' },
]

export function precioPara(idServicio: number, especie: string, pesoKg: number): number {
  const base = servicios.find((s) => s.id === idServicio)?.precioBase ?? 0
  const t = tarifas.find((x) => x.idServicio === idServicio && (x.especie === especie || x.especie === 'Todas') && pesoKg >= x.pesoMin && pesoKg <= x.pesoMax)
  return t ? t.precio : base
}

export const citasIniciales = (): Cita[] => {
  const f = hoyISO()
  const c = (id: number, hora: string, idCliente: number, idMascota: number, idServicio: number, idVeterinario: number, estado: Cita['estado'], idConsultorio: number | null, origen: Cita['origen'] = 'MOSTRADOR'): Cita => {
    const m = mascotasIniciales.find((x) => x.id === idMascota)!
    const s = servicios.find((x) => x.id === idServicio)!
    return { id, fecha: f, hora, duracionMin: s.duracionMin, idCliente, idMascota, idServicio, idVeterinario, idConsultorio, estado, costoEstimado: precioPara(idServicio, m.especie, m.pesoKg), origen }
  }
  return [
    c(1, '09:00', 1, 1, 1, 10, 'FINALIZADA', 1),
    c(2, '09:30', 2, 3, 2, 10, 'FINALIZADA', 2, 'TELEFONO'),
    c(3, '10:00', 3, 4, 7, 12, 'EN_ATENCION', 2, 'EN_LINEA'),
    c(4, '10:30', 4, 5, 1, 10, 'EN_SALA_ESPERA', null),
    c(5, '11:00', 1, 2, 3, 10, 'EN_SALA_ESPERA', null, 'EN_LINEA'),
    c(6, '11:30', 5, 6, 6, 11, 'PENDIENTE', null, 'TELEFONO'),
    c(7, '12:00', 2, 3, 5, 11, 'PENDIENTE', null),
    c(8, '12:30', 4, 5, 2, 12, 'PENDIENTE', null, 'EN_LINEA'),
    c(9, '13:30', 3, 4, 4, 11, 'PENDIENTE', 3),
    c(10, '16:00', 5, 6, 1, 10, 'CANCELADA', null, 'EN_LINEA'),
  ]
}

export const ordenesIniciales = (): Orden[] => [
  {
    id: 101, idCita: 1, idCliente: 1, idMascota: 1, idVeterinario: 10, estado: 'PENDIENTE_COBRO', fecha: ahora(-40), pagos: [],
    detalles: [
      { id: 1, tipo: 'SERVICIO', descripcionSnapshot: 'Consulta general', precioUnitarioSnapshot: 350, cantidad: 1 },
      { id: 2, tipo: 'INSUMO_CLINICO', descripcionSnapshot: 'Antibiótico inyectable (dosis)', precioUnitarioSnapshot: 180, cantidad: 1 },
      { id: 3, tipo: 'INSUMO_CLINICO', descripcionSnapshot: 'Jeringa estéril 5 ml', precioUnitarioSnapshot: 15, cantidad: 2 },
    ],
  },
  {
    id: 102, idCita: 2, idCliente: 2, idMascota: 3, idVeterinario: 10, estado: 'PENDIENTE_COBRO', fecha: ahora(-12), pagos: [],
    detalles: [
      { id: 4, tipo: 'SERVICIO', descripcionSnapshot: 'Vacunación múltiple', precioUnitarioSnapshot: 280, cantidad: 1 },
      { id: 5, tipo: 'INSUMO_CLINICO', descripcionSnapshot: 'Vacuna polivalente canina', precioUnitarioSnapshot: 220, cantidad: 1 },
    ],
  },
  {
    id: 90, idCita: null, idCliente: 3, idMascota: null, idVeterinario: null, estado: 'PAGADA', fecha: ahora(-180), folioRecibo: 'REC-2026-000090',
    detalles: [
      { id: 6, tipo: 'PRODUCTO_TIENDA', descripcionSnapshot: 'Collar ajustable mediano', precioUnitarioSnapshot: 120, cantidad: 1, idProducto: 3 },
      { id: 7, tipo: 'PRODUCTO_TIENDA', descripcionSnapshot: 'Shampoo hipoalergénico 500 ml', precioUnitarioSnapshot: 175, cantidad: 2, idProducto: 5 },
    ],
    pagos: [{ id: 1, metodo: 'EFECTIVO', monto: 545.2, referencia: '' }],
  },
  {
    id: 91, idCita: null, idCliente: 5, idMascota: 6, idVeterinario: 11, estado: 'PAGADA', fecha: ahora(-300), folioRecibo: 'REC-2026-000091',
    detalles: [
      { id: 8, tipo: 'SERVICIO', descripcionSnapshot: 'Limpieza dental', precioUnitarioSnapshot: 1200, cantidad: 1 },
      { id: 9, tipo: 'INSUMO_CLINICO', descripcionSnapshot: 'Anestesia inhalada', precioUnitarioSnapshot: 450, cantidad: 1 },
    ],
    pagos: [
      { id: 2, metodo: 'TARJETA', monto: 1000, referencia: 'AUT-882731' },
      { id: 3, metodo: 'EFECTIVO', monto: 914, referencia: '' },
    ],
  },
  {
    id: 85, idCita: null, idCliente: 4, idMascota: null, idVeterinario: null, estado: 'CANCELADA', fecha: ahora(-1500), pagos: [],
    detalles: [{ id: 10, tipo: 'PRODUCTO_TIENDA', descripcionSnapshot: 'Correa retráctil 5 m', precioUnitarioSnapshot: 210, cantidad: 1, idProducto: 4 }],
  },
]

export const notificacionesIniciales = (): Notificacion[] => [
  { id: 1, tipo: 'ORDEN_COBRO', mensaje: 'Dr. Carlos Ramírez cerró la consulta de Rocky: orden #102 lista para cobro.', fecha: ahora(-12), leida: false },
  { id: 2, tipo: 'ORDEN_COBRO', mensaje: 'Dr. Carlos Ramírez cerró la consulta de Max: orden #101 lista para cobro.', fecha: ahora(-40), leida: false },
  { id: 3, tipo: 'CITA_EN_LINEA', mensaje: 'Nueva cita en línea: Simba · Vacunación múltiple · 12:30.', fecha: ahora(-95), leida: false },
  { id: 4, tipo: 'CITA_CANCELADA', mensaje: 'Patricia Vásquez canceló su cita de las 16:00 (Toby).', fecha: ahora(-210), leida: true },
]
