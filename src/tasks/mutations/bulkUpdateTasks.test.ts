import { beforeEach, describe, expect, it, vi } from "vitest"
import db from "db"
import sendNotification from "src/notifications/utils/sendNotification"
import bulkUpdateTasks from "./bulkUpdateTasks"

vi.mock("db", () => {
  const db: any = {
    task: { findMany: vi.fn(), count: vi.fn(), update: vi.fn() },
    taskLog: { create: vi.fn() },
    projectMember: { findMany: vi.fn() },
    kanbanBoard: { findUnique: vi.fn() },
    user: { findUnique: vi.fn() },
  }
  db.$transaction = vi.fn((run) => run(db))
  return {
    default: db,
    CompletedAs: { INDIVIDUAL: "INDIVIDUAL", TEAM: "TEAM" },
    Status: { COMPLETED: "COMPLETED" },
  }
})
vi.mock("src/notifications/utils/sendNotification", () => ({ default: vi.fn() }))
vi.mock("src/projectprivileges/utils/requireAccess", () => ({
  requireProjectManager: vi.fn(),
  requireInProject: vi.fn(),
}))

const mockDb = db as any
const ctx = { session: { $authorize: vi.fn(), userId: 1 } } as any

describe("bulkUpdateTasks", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockDb.task.findMany.mockResolvedValue([
      {
        id: 10,
        name: "A",
        containerId: 1,
        deadline: null,
        tags: [{ key: "old", value: "old" }],
        taskLogs: [{ assignedToId: 5 }],
      },
    ])
    mockDb.task.count.mockResolvedValue(3)
    const members = [
      { id: 5, name: null, users: [{ id: 50 }] },
      { id: 6, name: "Team", users: [{ id: 60 }] },
    ]
    mockDb.projectMember.findMany.mockImplementation(async ({ where }) =>
      members.filter((member) => where.id.in.includes(member.id))
    )
    mockDb.kanbanBoard.findUnique.mockResolvedValue({ id: 2, name: "Done" })
  })

  it("adds only new assignees and tags, and leaves unset fields alone", async () => {
    await bulkUpdateTasks(
      { projectId: 9, taskIds: [10], projectMembersId: [5], teamsId: [6], tags: ["old", "new"] },
      ctx
    )

    const { data } = mockDb.task.update.mock.calls[0][0]
    expect(data.assignedMembers).toEqual({ connect: [{ id: 6 }] })
    expect(data.tags.map((tag) => tag.value)).toEqual(["old", "new"])
    expect(data.deadline).toBeUndefined()
    expect(data.containerId).toBeUndefined()
    expect(mockDb.taskLog.create).toHaveBeenCalledTimes(1)
    expect(mockDb.taskLog.create).toHaveBeenCalledWith({
      data: { taskId: 10, assignedToId: 6, completedAs: "TEAM" },
    })
    expect(vi.mocked(sendNotification).mock.calls[0]![0].recipients).toEqual([60])
  })

  it("puts a moved task at the bottom of the column and completes it in Done", async () => {
    await bulkUpdateTasks({ projectId: 9, taskIds: [10], containerId: 2 }, ctx)

    const { data } = mockDb.task.update.mock.calls[0][0]
    expect(data).toMatchObject({ containerId: 2, containerTaskOrder: 3, status: "COMPLETED" })
    expect(sendNotification).not.toHaveBeenCalled()
  })
})
