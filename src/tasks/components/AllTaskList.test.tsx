import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, test, vi } from "vitest"

const usePaginatedQuery = vi.fn()
vi.mock("@blitzjs/rpc", () => ({
  usePaginatedQuery: (...args: unknown[]) => usePaginatedQuery(...args),
}))
vi.mock("@blitzjs/next", () => ({ Routes: new Proxy({}, { get: () => () => "/" }) }))
vi.mock("src/tasks/queries/getTasks", () => ({ default: {} }))
vi.mock("src/users/hooks/useCurrentUser", () => ({ useCurrentUser: () => ({ id: 1 }) }))
vi.mock("../hooks/useHideDoneTasks", () => ({
  useHideDoneTasks: () => ({ hideDone: false, setHideDone: vi.fn(), hiddenTaskIds: [] }),
}))
vi.mock("src/core/components/DateFormat", () => ({ default: () => null }))

import { AllTasksList } from "./AllTaskList"

// 25 tasks, so three pages. Only the last one is completed.
const tasks = Array.from({ length: 25 }, (_, index) => {
  const id = index + 1
  return {
    id,
    projectId: 1,
    name: `Task number ${id}`,
    // task 24 is overdue, task 23 has an unread comment
    deadline: id === 24 ? new Date(2020, 0, 1) : null,
    project: { name: "Project" },
    taskLogs: [
      {
        id,
        taskId: id,
        assignedToId: 1,
        createdAt: new Date(2026, 0, 1),
        status: id === 25 ? "COMPLETED" : "NOT_COMPLETED",
        comments: id === 23 ? [{ commentReadStatus: [{ read: false }] }] : [],
      },
    ],
  }
})

describe("all tasks table", () => {
  afterEach(cleanup)

  test("filters and sorts across every page, not just the one on screen", async () => {
    usePaginatedQuery.mockReturnValue([{ tasks }])
    render(<AllTasksList />)

    // the whole list is asked for
    expect(usePaginatedQuery.mock.calls[0]![1]).not.toHaveProperty("take")
    expect(screen.queryByText("Task number 25")).toBeNull()

    // filter on a calculated column to reach a task from the last page
    const completionMin = screen.getAllByPlaceholderText(/^Min/)[0]!
    fireEvent.change(completionMin, { target: { value: "100" } })

    await waitFor(() => expect(screen.getByText("Task number 25")).toBeTruthy(), { timeout: 2000 })
    expect(screen.queryByText("Task number 1")).toBeNull()
  })

  test("the Done switch starts on when done tasks are not hidden", () => {
    usePaginatedQuery.mockReturnValue([{ tasks }])
    render(<AllTasksList />)

    expect((screen.getByLabelText("Done") as HTMLInputElement).checked).toBe(true)
  })

  test.each([
    ["Overdue", "Task number 24"],
    ["Unread", "Task number 23"],
  ])("the %s switch leaves just the matching task", (label, name) => {
    usePaginatedQuery.mockReturnValue([{ tasks }])
    render(<AllTasksList />)

    fireEvent.click(screen.getByLabelText(label))

    expect(screen.getByText(name)).toBeTruthy()
    expect(screen.queryByText("Task number 1")).toBeNull()
  })
})
