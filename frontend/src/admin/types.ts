export type Rol = 'ADMIN' | 'VETERINARIO' | 'CAJERO' | 'CLIENTE'
export interface Usuario {
  id: number; idUsuario?: number; correo: string; rol: Rol; activo: boolean
  nombre: string; apellidos: string; telefono: string
  cedula?: string; especialidades?: string
}
export interface HorarioPersonal { id: number; idUsuario: number; dia: number; inicio: string; fin: string }
export type TipoBloqueo = 'PERSONAL' | 'CIRUGIA' | 'DIA_LIBRE'
export interface Bloqueo { id: number; idUsuario: number; tipo: TipoBloqueo; fecha: string; inicio: string; fin: string; motivo: string }
export interface HorarioClinica { dia: number; apertura: string; cierre: string; laborable: boolean }
export interface TipoConsultorio { id: number; nombre: string; activo: boolean }
export interface Consultorio { id: number; nombre: string; idTipo: number; activo: boolean }
export interface Categoria { id: number; nombre: string; descripcion: string; activo: boolean }
export interface Servicio { id: number; idCategoria: number; idTipo: number; nombre: string; duracion: number; precioBase: number; descripcion: string; activo: boolean }
export interface Tarifa { id: number; idServicio: number; especie: string; pesoMin: number; pesoMax: number; precio: number }
export type TipoProducto = 'MEDICAMENTO' | 'INSUMO_CLINICO' | 'TIENDA'
export interface Producto { id: number; sku: string; nombre: string; tipo: TipoProducto; unidad: string; precio: number; stockActual: number; stockMinimo: number; activo: boolean }
export type TipoMov = 'ENTRADA' | 'SALIDA_CONSULTA' | 'SALIDA_VENTA' | 'AJUSTE'
export interface Movimiento { id: number; idProducto: number; tipo: TipoMov; cantidad: number; referencia: string; idUsuario: number; fecha: string }
export type EstadoCita = 'PENDIENTE' | 'EN_SALA_ESPERA' | 'EN_ATENCION' | 'FINALIZADA' | 'CANCELADA'
export interface CitaAdmin {
  id: number; inicio: string; duracion: number
  cliente: string; mascota: string; especie: string
  idServicio: number; idVet: number; idConsultorio: number
  costo: number; estado: EstadoCita; idOrden?: number; notas: string
  historial: { estado: string; fecha: string; por: string }[]
}
export type EstadoOrden = 'PENDIENTE_COBRO' | 'PAGADA' | 'CANCELADA'
export interface OrdenAdmin {
  id: number; folio?: string; cliente: string; fecha: string; estado: EstadoOrden; idCita?: number
  detalles: { desc: string; precio: number; cant: number; tipo: string }[]
  pagos: { metodo: string; monto: number; ref: string }[]
}
export type Canal = 'EMAIL' | 'PUSH' | 'WHATSAPP' | 'IN_APP'
export type EstadoNotif = 'PENDIENTE' | 'ENVIADA' | 'FALLIDA'
export interface NotifAdmin { id: number; canal: Canal; tipo: string; destinatario: string; estado: EstadoNotif; fecha: string; error?: string }

export const IVA = 0.16
export const totalOrden = (o: OrdenAdmin) => +(o.detalles.reduce((s, d) => s + d.precio * d.cant, 0) * (1 + IVA)).toFixed(2)
