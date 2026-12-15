import { describe, expect, test } from "vitest"
import { isTaskInView, projectTaskWhere } from "./projectTaskView"

// Task 1: mine, my part done, still open. Task 2: someone else's, marked complete.
const tasks = [
  { id: 1, completed: false },
  { id: 2, completed: true },
]
const shown = (onlyMine: boolean, hideDone: boolean) => {
  const view = { onlyMine, hideDone, userId: 7, myDoneTaskIds: [1] }
  return tasks.filter((task) => isTaskInView(task, view, [1])).map((task) => task.id)
}

describe("project task view", () => {
  test("shows everything with both switches at rest", () => {
    expect(shown(false, false)).toEqual([1, 2])
  })

  test("across the project, done means marked complete", () => {
    expect(shown(false, true)).toEqual([1])
  })

  test("among my tasks, done means my part is finished", () => {
    expect(shown(true, false)).toEqual([1])
    expect(shown(true, true)).toEqual([])
  })

  test("asks the database for the same thing", () => {
    const view = { userId: 7, myDoneTaskIds: [1] }
    expect(projectTaskWhere({ ...view, onlyMine: false, hideDone: true })).toEqual([
      { status: { not: "COMPLETED" } },
    ])
    expect(projectTaskWhere({ ...view, onlyMine: true, hideDone: true })).toEqual([
      { assignedMembers: { some: { users: { some: { id: 7 } } } } },
      { id: { notIn: [1] } },
    ])
  })
})
