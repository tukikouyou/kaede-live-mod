/** Where the pet was dropped, in cells in from the right and up from the foot of its range. */
export type Spot = { right: number; bottom: number }

declare module 'claude-code' {
  interface PluginState {
    'kaede-live-full': { spot: Spot | null }
  }
}
