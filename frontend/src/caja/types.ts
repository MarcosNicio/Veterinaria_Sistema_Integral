export type EstadoCita = 'PENDIENTE' | 'EN_SALA_ESPERA' | 'EN_ATENCION' | 'FINALIZADA' | 'CANCELADA'
export type EstadoOrden = 'PENDIENTE_COBRO' | 'PAGADA' | 'CANCELADA'
export type MetodoPago = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA'
export type TipoDetalle = 'SERVICIO' | 'INSUMO_CLINICO' | 'PRODUCTO_TIENDA'
export type Especie = 'Perro' | 'Gato' | 'Ave' | 'Conejo' | 'Otro'

export interface ResponsableExtra {
  id: number
  nombre: string
  parentesco: string
  telefono: string
}

export interface Cliente {
  id: number
  nombre: string
  telefono: string
  email: string
  /** NULL = cliente presencial sin cuenta web */
  idUsuario: number | null
  responsivaUrl?: string
  responsables: ResponsableExtra[]
}

export interface Mascota {
  id: number
  idCliente: number
  nombre: string
  especie: Especie
  raza: string
  pesoKg: number
  edad: string
  sexo?: 'MACHO' | 'HEMBRA'
}

export interface Personal {
  id: number
  nombre: string
  rol: 'VETERINARIO' | 'CAJERO'
  especialidad?: string
  telefono: string
  email: string
  numEmpleado: string
  fechaIngreso: string
}

export interface Consultorio {
  id: number
  nombre: string
  tipo: string
}

export interface Servicio {
  id: number
  nombre: string
  categoria: string
  duracionMin: number
  precioBase: number
}

export interface TarifaServicio {
  idServicio: number
  especie: Especie | 'Todas'
  pesoMin: number
  pesoMax: number
  precio: number
}

export interface Producto {
  id: number
  sku: string
  nombre: string
  precioUnitario: number
  stock: number
}

export interface Cita {
  id: number
  fecha: string // YYYY-MM-DD
  hora: string // HH:mm
  duracionMin: number
  idCliente: number
  idMascota: number
  idServicio: number
  idVeterinario: number
  idConsultorio: number | null
  estado: EstadoCita
  costoEstimado: number
  origen: 'MOSTRADOR' | 'TELEFONO' | 'EN_LINEA'
}

export interface OrdenDetalle {
  id: number
  tipo: TipoDetalle
  descripcionSnapshot: string
  precioUnitarioSnapshot: number
  cantidad: number
  idProducto?: number
}

export interface Pago {
  id: number
  metodo: MetodoPago
  monto: number
  referencia: string
}

export interface Orden {
  id: number
  /** NULL = venta directa de tienda */
  idCita: number | null
  idCliente: number | null
  idMascota: number | null
  idVeterinario: number | null
  estado: EstadoOrden
  fecha: string // ISO
  detalles: OrdenDetalle[]
  pagos: Pago[]
  folioRecibo?: string
}

export interface Notificacion {
  id: number
  tipo: 'ORDEN_COBRO' | 'CITA_EN_LINEA' | 'CITA_CANCELADA'
  mensaje: string
  fecha: string
  leida: boolean
}

export const TASA_IVA = 0.16
