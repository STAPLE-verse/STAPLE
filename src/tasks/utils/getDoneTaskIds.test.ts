import { describe, expect, test, vi } from "vitest"

vi.mock("db", () => ({ Status: { COMPLETED: "COMPLETED", NOT_COMPLETED: "NOT_COMPLETED" } }))

import { getDoneTaskIds } from "./getDoneTaskIds"

const log = (taskId: number, assignedToId: number, status: string, day: number) =>
  ({ taskId, assignedToId, status, createdAt: new Date(2026, 0, day) } as any)

describe("getDoneTaskIds", () => {
  test("goes by the latest log", () => {
    expect(
      getDoneTaskIds([
        log(1, 10, "NOT_COMPLETED", 1),
        log(1, 10, "COMPLETED", 2),
        log(2, 10, "COMPLETED", 1),
        log(2, 10, "NOT_COMPLETED", 2),
      ])
    ).toEqual([1])
  })

  test("needs every one of the person's assignments on a task to be completed", () => {
    expect(getDoneTaskIds([log(1, 10, "COMPLETED", 2), log(1, 11, "NOT_COMPLETED", 1)])).toEqual([])
  })
})
