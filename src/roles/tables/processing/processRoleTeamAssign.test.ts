import { describe, expect, it } from "vitest"
import { processRoleTeamAssign } from "./processRoleTeamAssign"

const writing = { id: 1, name: "Writing" }
const software = { id: 2, name: "Software" }
const user = (id: number, username: string) => ({ id, username, firstName: null, lastName: null })

describe("processRoleTeamAssign", () => {
  it("shows only the roles that every member of the team has", () => {
    const teams = [{ id: 10, projectId: 9, name: "Data", users: [user(1, "a"), user(2, "b")] }]
    const contributors = [
      { users: [user(1, "a")], roles: [writing, software] },
      { users: [user(2, "b")], roles: [software] },
    ]

    expect(processRoleTeamAssign(teams, contributors)).toEqual([
      { id: 10, projectId: 9, name: "Data", members: "a, b", sharedRoleNames: "Software" },
    ])
  })
})
