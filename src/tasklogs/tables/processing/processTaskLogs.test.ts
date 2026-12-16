import { MemberPrivileges } from "@prisma/client"
import { describe, expect, it } from "vitest"
import { processTaskLogHistory } from "./processTaskLogs"

describe("processTaskLogHistory", () => {
  it("gives each row the viewer's privilege, so managers can change approval", () => {
    const log = { id: 1, taskId: 2, createdAt: new Date(), task: { name: "Task" } }

    const [row] = processTaskLogHistory([log as any], [], MemberPrivileges.PROJECT_MANAGER)

    expect(row!.privilege).toBe(MemberPrivileges.PROJECT_MANAGER)
  })
})
