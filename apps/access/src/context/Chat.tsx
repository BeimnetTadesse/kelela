import { createContext, useCallback, useContext, useRef, useState, type ReactNode, type RefObject } from 'react'

// Whether the floating guide chat is open. In memory only: never in the URL or storage.
type Ctx = { open: boolean; setOpen: (o: boolean) => void; opener: RefObject<HTMLElement | null> }
const C = createContext<Ctx>({ open: false, setOpen: () => {}, opener: { current: null } })

export function ChatProvider({ children }: { children: ReactNode }) {
  const [open, setState] = useState(false)
  const opener = useRef<HTMLElement | null>(null)
  // Note what had focus at the moment of opening, before the chat moves focus into itself.
  const setOpen = useCallback((next: boolean) => {
    const active = document.activeElement as HTMLElement | null
    if (next && active && active !== document.body && !active.closest('#guide-chat')) opener.current = active
    setState(next)
  }, [])
  return <C.Provider value={{ open, setOpen, opener }}>{children}</C.Provider>
}

export const useChat = () => useContext(C)
