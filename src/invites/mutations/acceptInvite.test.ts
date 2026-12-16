import { beforeEach, describe, expect, test, vi } from "vitest"

const db = {
  invitation: { findUnique: vi.fn(), delete: vi.fn() },
  projectPrivilege: { findFirst: vi.fn(), create: vi.fn() },
  projectMember: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
  task: { findMany: vi.fn() },
  project: { findFirst: vi.fn() },
}
vi.mock("db", () => ({
  default: new Proxy({}, { get: (_t, model: string) => (db as any)[model] }),
  AutoAssignNew: { ALL: "ALL", CONTRIBUTOR: "CONTRIBUTOR" },
  CompletedAs: { INDIVIDUAL: "INDIVIDUAL" },
  MemberPrivileges: { PROJECT_MANAGER: "PROJECT_MANAGER", CONTRIBUTOR: "CONTRIBUTOR" },
}))
vi.mock("src/projectprivileges/utils/requireAccess", () => ({
  requireSelf: vi.fn(),
  requireInviteAccess: vi.fn(),
}))
vi.mock("src/notifications/utils/sendNotification", () => ({ default: vi.fn() }))
vi.mock("@blitzjs/next", () => ({
  Routes: { InvitesPage: () => ({ href: "/invites" }), ShowTaskPage: () => ({ href: "/t" }) },
}))

import acceptInvite from "./acceptInvite"

const ME = 7
const ctx: any = { session: { userId: ME, $authorize: vi.fn(), $isAuthorized: () => true } }
const accept = () => acceptInvite({ id: 1, userId: ME, invitationCode: "code" }, ctx)

describe("acceptInvite", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    db.invitation.findUnique.mockResolvedValue({
      id: 1,
      projectId: 3,
      privilege: "CONTRIBUTOR",
      reassignmentFor: null,
      roles: [],
      pendingTeams: [],
    })
    db.projectPrivilege.findFirst.mockResolvedValue(null)
    db.projectPrivilege.create.mockResolvedValue({ privilege: "CONTRIBUTOR" })
    db.projectMember.findFirst.mockResolvedValue(null)
    db.projectMember.create.mockResolvedValue({ id: 50 })
    db.task.findMany.mockResolvedValue([])
    db.project.findFirst.mockResolvedValue({ id: 3, name: "Project" })
  })

  test("someone already on the project can't be added a second time", async () => {
    db.projectPrivilege.findFirst.mockResolvedValue({ id: 9 })

    await expect(accept()).rejects.toThrow("already on this project")
    expect(db.projectPrivilege.create).not.toHaveBeenCalled()
    expect(db.invitation.delete).not.toHaveBeenCalled()
  })

  test("another account's old membership is not restored for whoever has the code", async () => {
    db.invitation.findUnique.mockResolvedValue({
      id: 1,
      projectId: 3,
      privilege: "CONTRIBUTOR",
      reassignmentFor: 40,
      roles: [],
      pendingTeams: [],
    })

    await accept()

    expect(db.projectMember.update).not.toHaveBeenCalled()
    expect(db.projectMember.create).toHaveBeenCalled()
  })
})
