import { describe, expect, it } from "vitest"
import { groupByRole, rolesInUse } from "./groupByRole"

const writing = { id: 1, name: "Writing" }
const software = { id: 2, name: "Software" }
const user = (id: number, username: string) => ({ id, username, firstName: null, lastName: null })

const tasks = [
  { id: 1, name: "Draft", status: "COMPLETED", container: { name: "Done" }, roles: [writing] },
  { id: 2, name: "Build", status: "NOT_COMPLETED", container: { name: "Doing" }, roles: [] },
]
const members = [
  { id: 10, users: [user(1, "a")], roles: [writing] },
  { id: 11, users: [user(2, "b")], roles: [software] },
]

describe("viewing by role", () => {
  it("lists each role in use once, by name", () => {
    expect(rolesInUse(tasks, members)).toEqual([software, writing])
  })

  it("gathers the tasks and people under a role", () => {
    const found = groupByRole(writing.id, tasks, members)

    expect(found.tasks.map((task) => task.name)).toEqual(["Draft"])
    expect(found.people.map((person) => person.name)).toEqual(["a"])
  })
})
