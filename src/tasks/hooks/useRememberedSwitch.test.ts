import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { useRememberedSwitch } from "./useRememberedSwitch"

describe("useRememberedSwitch", () => {
  // Node has an unusable localStorage of its own that gets in the way, so stand one in
  beforeEach(() => {
    const saved = new Map<string, string>()
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
    })
  })

  test("starts off, and comes back how it was left, per key", () => {
    const first = renderHook(() => useRememberedSwitch("project-1"))
    expect(first.result.current[0]).toBe(false)
    act(() => first.result.current[1](true))
    first.unmount()

    const again = renderHook(({ key }) => useRememberedSwitch(key), {
      initialProps: { key: "project-1" },
    })
    expect(again.result.current[0]).toBe(true)

    again.rerender({ key: "project-2" })
    expect(again.result.current[0]).toBe(false)
  })
})
