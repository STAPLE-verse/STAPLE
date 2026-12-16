import { describe, expect, it, vi } from "vitest"
import { serialize } from "superjson"
import { protectSecrets } from "./protectSecrets"

const call = (params: unknown, result: unknown = null) => {
  const { json, meta } = serialize(params)
  const req = { method: "POST", body: { params: json, meta: { params: meta } } }
  const sent = vi.fn()
  const res = { json: sent, status: vi.fn(() => ({ json: sent })) }
  const handler = vi.fn((_req, response: any) => response.json({ result, error: null }))
  protectSecrets(handler)(req, res, {})
  return { handler, body: sent.mock.calls[0]![0], res }
}

describe("protectSecrets", () => {
  it("removes secret fields from results at any depth", () => {
    const user = { username: "a", hashedPassword: "x", sessions: [{ hashedSessionToken: "y" }] }
    const { body } = call({}, { projectMembers: [{ users: [user] }] })

    expect(body.result).toEqual({
      projectMembers: [{ users: [{ username: "a", sessions: [{}] }] }],
    })
  })

  it.each([
    { where: { users: { some: { hashedPassword: { startsWith: "a" } } } } },
    { orderBy: [{ hashedPassword: "asc" }] },
    { include: { users: { include: { sessions: true } } } },
    { where: { OR: [{ tokens: { some: {} } }] } },
    { distinct: ["hashedPassword"] },
  ])("refuses a query that names a secret: %j", (params) => {
    const { handler, res } = call(params)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(handler).not.toHaveBeenCalled()
  })

  it("leaves ordinary requests and saved form data alone", () => {
    const { handler } = call({
      where: { username: { contains: "hashed" } },
      metadata: { sessions: 3, tokens: ["a"] },
    })

    expect(handler).toHaveBeenCalled()
  })
})
