import { describe, expect, it } from "vitest"
import { rolesByCompletion } from "./rolesByCompletion"

describe("rolesByCompletion", () => {
  it("splits task roles by whether the contributor finished the task", () => {
    const tasks = [
      { id: 1, roles: [{ name: "Writing" }, { name: "Analysis" }] },
      { id: 2, roles: [{ name: "Writing" }] },
      { id: 3 },
    ]

    expect(rolesByCompletion(tasks, [{ taskId: 1, status: "COMPLETED" }])).toEqual({
      completed: ["Analysis", "Writing"],
      uncompleted: ["Writing"],
    })
  })
})
