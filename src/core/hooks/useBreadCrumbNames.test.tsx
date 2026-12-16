import { renderHook, waitFor } from "@testing-library/react"
import { invoke } from "@blitzjs/rpc"
import { describe, expect, it, vi } from "vitest"
import { BreadcrumbCacheProvider } from "../components/BreadcrumbCacheContext"
import { useBreadcrumbNames } from "./useBreadCrumbNames"

vi.mock("@blitzjs/rpc", () => ({ invoke: vi.fn() }))
vi.mock("../queries/getBreadcrumbLabel", () => ({ default: {} }))

describe("useBreadcrumbNames", () => {
  it("picks up a new name on the next page change", async () => {
    vi.mocked(invoke).mockResolvedValue("Old name")
    const { result, rerender } = renderHook(({ path }) => useBreadcrumbNames(path.split("/")), {
      initialProps: { path: "tasks/1/edit" },
      wrapper: BreadcrumbCacheProvider,
    })
    await waitFor(() => expect(result.current["task:1"]).toBe("Old name"))

    vi.mocked(invoke).mockResolvedValue("New name")
    rerender({ path: "tasks/1" })

    await waitFor(() => expect(result.current["task:1"]).toBe("New name"))
  })
})
