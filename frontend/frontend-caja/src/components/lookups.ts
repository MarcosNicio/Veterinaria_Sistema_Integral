import { useStore } from '../store'
import { consultorios, servicios, veterinarios } from '../data/mock'

export function useLookups() {
  const { clientes, mascotas } = useStore()
  return {
    cliente: (id: number | null | undefined) => clientes.find((c) => c.id === id),
    mascota: (id: number | null | undefined) => mascotas.find((m) => m.id === id),
    vet: (id: number | null | undefined) => veterinarios.find((v) => v.id === id),
    servicio: (id: number) => servicios.find((s) => s.id === id),
    consultorio: (id: number | null | undefined) => consultorios.find((c) => c.id === id),
  }
}
