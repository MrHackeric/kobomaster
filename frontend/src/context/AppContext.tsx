// context/AppContext.tsx
import React, { createContext, useContext, useReducer, ReactNode } from 'react'
import { ConnectState, Tool } from '../types'
import { initialConnect, AppModel } from '../models/AppModel'

interface AppCtx {
  connect: ConnectState
  tool: Tool
  setTool: (t: Tool) => void
  setConnect: (u: (s: ConnectState) => ConnectState) => void
}

const Ctx = createContext<AppCtx>({
  connect: initialConnect, tool: 'landing',
  setTool: () => {}, setConnect: () => {},
})

type Action =
  | { type: 'TOOL'; payload: Tool }
  | { type: 'CONNECT'; updater: (s: ConnectState) => ConnectState }

interface State { connect: ConnectState; tool: Tool }

function reducer(state: State, action: Action): State {
  if (action.type === 'TOOL')    return { ...state, tool: action.payload }
  if (action.type === 'CONNECT') return { ...state, connect: action.updater(state.connect) }
  return state
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { connect: initialConnect, tool: 'landing' })

  return (
    <Ctx.Provider value={{
      connect:    state.connect,
      tool:       state.tool,
      setTool:    (t) => dispatch({ type: 'TOOL', payload: t }),
      setConnect: (u) => dispatch({ type: 'CONNECT', updater: u }),
    }}>
      {children}
    </Ctx.Provider>
  )
}

export const useApp = () => useContext(Ctx)
