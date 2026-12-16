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

  test("overdue leaves out tasks that are finished, not yet due, or undated", () => {
    const view = {
      onlyMine: false,
      hideDone: false,
      userId: 7,
      myDoneTaskIds: [],
      overdueBefore: new Date(2026, 5, 1),
    }
    const past = new Date(2026, 0, 1)
    const overdue = [
      { id: 1, completed: false, deadline: past },
      { id: 2, completed: true, deadline: past },
      { id: 3, completed: false, deadline: new Date(2026, 11, 1) },
      { id: 4, completed: false, deadline: null },
    ].filter((task) => isTaskInView(task, view, []))

    expect(overdue.map((task) => task.id)).toEqual([1])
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
