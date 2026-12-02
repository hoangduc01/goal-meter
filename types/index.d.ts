export type Action = {
  id: string
  tool: string
  detail: string
  startedAt: number
  ms?: number
  isError?: boolean
}
export type Goal = {
  text: string
  startedAt: number
  ms?: number
  actions: number
  isDone: boolean
}
export type Meter = { startedAt: number; goals: Goal[]; actions: Action[] }

declare module 'claude-code' {
  interface PluginState {
    'goal-meter': { meter: Shaped<Meter>; tick: number }
  }
}
