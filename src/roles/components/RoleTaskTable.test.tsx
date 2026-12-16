/**
 * @vitest-environment jsdom
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { MultiSelectProvider, useMultiSelect } from "src/core/components/fields/MultiSelectContext"
import { RoleTaskTable } from "./RoleTaskTable"

// The shared test setup swaps links for their text; this test needs real ones
vi.mock("next/link", () => ({
  default: ({ children, href }) => <a href={href.pathname}>{children}</a>,
}))

const tasks = [
  { id: 1, projectId: 9, name: "English Datasets", description: "", roles: [] },
  { id: 2, projectId: 9, name: "Write paper", description: "", roles: [] },
  { id: 3, projectId: 9, name: "Chinese Datasets", description: "", roles: [] },
]

const Selected = () => <output>{[...useMultiSelect().selectedIds].sort().join(",")}</output>

describe("RoleTaskTable select all", () => {
  it("selects and clears only the rows matching the search", async () => {
    render(
      <MultiSelectProvider>
        <RoleTaskTable tasks={tasks} />
        <Selected />
      </MultiSelectProvider>
    )
    const selected = () => screen.getByRole("status").textContent
    const selectAll = () => screen.getAllByRole("checkbox")[0]!
    const search = screen.getByLabelText("Search table data")

    // Pick a row that the search will then hide
    fireEvent.click(screen.getAllByRole("checkbox")[2]!)
    expect(selected()).toBe("2")

    fireEvent.change(search, { target: { value: "datasets" } })
    await waitFor(() => expect(screen.queryByText("Write paper")).toBeNull())

    expect(screen.getByRole("link", { name: "English Datasets" }).getAttribute("href")).toContain(
      "tasks"
    )

    fireEvent.click(selectAll())
    expect(selected()).toBe("1,2,3")

    fireEvent.click(selectAll())
    expect(selected()).toBe("2")
  })
})
