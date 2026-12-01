import { createContext, useContext, useState, type ReactNode } from 'react'
import type { Cita } from '../types'
import AgendarModal from './AgendarModal'

const Ctx = createContext<(c?: Cita) => void>(() => {})
export const useAgendar = () => useContext(Ctx)

export function AgendarProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ open: boolean; cita?: Cita }>({ open: false })
  return (
    <Ctx.Provider value={(cita) => setState({ open: true, cita })}>
      {children}
      {state.open && <AgendarModal cita={state.cita} onClose={() => setState({ open: false })} />}
    </Ctx.Provider>
  )
}
