import { useState } from "react"

const read = (key: string) => {
  try {
    return window.localStorage.getItem(key) === "true"
  } catch {
    // no storage (server render, or blocked by the browser): start off
    return false
  }
}

// A switch that stays how it was left, in this browser. Starts off.
export function useRememberedSwitch(key: string) {
  const [state, setState] = useState(() => ({ key, on: read(key) }))

  // moving to another project reuses this component, so look up that project's own choice
  if (state.key !== key) setState({ key, on: read(key) })

  const set = (on: boolean) => {
    setState({ key, on })
    try {
      window.localStorage.setItem(key, String(on))
    } catch {
      // the switch still works for this visit
    }
  }

  return [state.on, set] as const
}
