/**
 * @vitest-environment jsdom
 */
import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { TagTaskTable } from "./TagTaskTable"

// this person's member rows; the current user (id 1) is mocked in the shared test setup
vi.mock("@blitzjs/rpc", async () => ({
  ...(await vi.importActual<any>("@blitzjs/rpc")),
  useQuery: () => [[{ id: 5, projectId: 9 }], {}],
  useMutation: () => [vi.fn(), {}],
}))

const task = (id: number, name: string, userId: number) => ({
  id,
  projectId: 9,
  name,
  status: "NOT_COMPLETED",
  container: { name: "Doing" },
  formVersion: null,
  taskLogs: [
    {
      id: id * 10,
      taskId: id,
      assignedToId: userId,
      status: "NOT_COMPLETED",
      createdAt: new Date(),
      assignedTo: { name: null, users: [{ id: userId }] },
    },
  ],
})

describe("TagTaskTable", () => {
  it("offers My Part on the tasks assigned to this person only", () => {
    const tasks = [task(1, "Mine", 1), task(2, "Theirs", 2)]
    render(<TagTaskTable tasks={tasks as any} />)

    expect(screen.getByLabelText("My part of Mine")).toBeTruthy()
    expect(screen.queryByLabelText("My part of Theirs")).toBeNull()
  })
})
