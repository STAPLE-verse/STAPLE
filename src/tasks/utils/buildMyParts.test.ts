import { describe, expect, test } from "vitest"
import { buildMyParts } from "./buildMyParts"

const task = { id: 1, projectId: 5, name: "Write", formVersion: null }
const log = (id: number, teamName: string | null) => ({
  id,
  taskId: 1,
  status: "NOT_COMPLETED",
  metadata: null,
  assignedTo: { name: teamName },
})

describe("buildMyParts", () => {
  test("groups my assignments on a task, and records my own member of that project", () => {
    const parts = buildMyParts(
      [
        { log: log(10, null), task },
        { log: log(11, "Writers"), task },
      ],
      [
        { id: 3, projectId: 4 },
        { id: 9, projectId: 5 },
      ]
    )

    expect(parts[1]!.completedById).toBe(9)
    expect(parts[1]!.assignments.map((a) => a.teamName)).toEqual([null, "Writers"])
  })
})
