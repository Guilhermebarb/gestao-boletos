import { createContext, useContext, useState } from 'react'

const MesContext = createContext(null)

export function MesProvider({ children }) {
  const [mes, setMes] = useState(new Date().toISOString().slice(0, 7))
  return (
    <MesContext.Provider value={{ mes, setMes }}>
      {children}
    </MesContext.Provider>
  )
}

export const useMes = () => useContext(MesContext)
