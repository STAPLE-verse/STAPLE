import { beforeEach, describe, expect, test, vi } from "vitest"

const findFirst = vi.fn()
const removeContributor = vi.fn()
const notify = vi.fn()
vi.mock("db", () => ({
  default: { projectMember: { findFirst: (...args: unknown[]) => findFirst(...args) } },
}))
vi.mock("../utils/removeContributor", () => ({
  removeContributor: (...args: unknown[]) => removeContributor(...args),
}))

vi.mock("../utils/notifyManagersOfDeparture", () => ({
  notifyManagersOfDeparture: (...args: unknown[]) => notify(...args),
}))

import leaveProject from "./leaveProject"

const ctx = { session: { userId: 7, $authorize: () => {} } } as any

describe("leaveProject", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  test("removes the signed-in person's own membership", async () => {
    findFirst.mockResolvedValue({ id: 41 })
    await leaveProject({ projectId: 3 }, ctx)

    expect(findFirst.mock.calls[0]![0].where).toMatchObject({
      projectId: 3,
      name: null,
      users: { some: { id: 7 } },
    })
    expect(removeContributor).toHaveBeenCalledWith(41, ctx)
    expect(notify).toHaveBeenCalledWith(3, 7)
  })

  test("does nothing for someone who is not on the project", async () => {
    findFirst.mockResolvedValue(null)
    await expect(leaveProject({ projectId: 3 }, ctx)).rejects.toThrow("not a member")
    expect(removeContributor).not.toHaveBeenCalled()
    expect(notify).not.toHaveBeenCalled()
  })
})
