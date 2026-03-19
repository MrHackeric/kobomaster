// models/AppModel.ts — Pure state, no side-effects
import { ConnectState, KoboForm } from '../types'

export const initialConnect: ConnectState = {
  token:     sessionStorage.getItem('km_token') || '',
  connected: false,
  username:  '',
  forms:     [],
  demo:      false,
  error:     '',
}

export const AppModel = {
  setToken:    (s: ConnectState, token: string):     ConnectState => ({ ...s, token }),
  setError:    (s: ConnectState, error: string):     ConnectState => ({ ...s, error, connected: false }),
  setConnected:(s: ConnectState, username: string, forms: KoboForm[], demo: boolean): ConnectState =>
    ({ ...s, connected: true, username, forms: forms ?? [], demo: demo ?? false, error: '' }),
  disconnect:  (s: ConnectState):                   ConnectState =>
    ({ ...s, connected: false, username: '', forms: [], demo: false, error: '', token: '' }),
}