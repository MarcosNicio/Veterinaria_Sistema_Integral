import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

const Ctx = createContext<(msg: string) => void>(() => {})
export const useToast = () => useContext(Ctx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msgs, setMsgs] = useState<{ id: number; msg: string }[]>([])
  const push = useCallback((msg: string) => {
    const id = Date.now() + Math.random()
    setMsgs((m) => [...m, { id, msg }])
    setTimeout(() => setMsgs((m) => m.filter((x) => x.id !== id)), 3500)
  }, [])
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="fixed bottom-4 right-4 z-[60] space-y-2">
        {msgs.map((m) => <div key={m.id} className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white shadow-lg">{m.msg}</div>)}
      </div>
    </Ctx.Provider>
  )
}
