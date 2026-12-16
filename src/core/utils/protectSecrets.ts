import { deserialize, parse } from "superjson"

// Password hashes and login tokens never travel to or from the browser. Queries load whole
// user rows, and some take `include` or `where` from the browser, so this guards the one
// route every request passes through instead of relying on each query.

// Columns that must never be in a response
const SECRET_FIELDS = new Set([
  "hashedPassword",
  "hashedToken",
  "hashedSessionToken",
  "antiCSRFToken",
  "privateData",
])

// Parts of a request that end up in a database query
const QUERY_ARGUMENTS = new Set(["where", "include", "select", "orderBy", "cursor", "distinct"])

// Filtering or sorting on a secret would let it be guessed a character at a time
const isSecretName = (name: string) =>
  name === "sessions" || name === "tokens" || /hashed|antiCSRFToken|privateData/.test(name)

const namesSecret = (value: unknown, inQuery: boolean): boolean => {
  if (!value || typeof value !== "object") return false

  return Object.entries(value).some(([key, child]) => {
    if (inQuery && !Array.isArray(value) && isSecretName(key)) return true
    // `distinct` lists field names as values
    if (key === "distinct" && [child].flat().some((name) => isSecretName(String(name)))) return true
    return namesSecret(child, inQuery || QUERY_ARGUMENTS.has(key))
  })
}

export const removeSecrets = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(removeSecrets)
  if (!value || Object.getPrototypeOf(value) !== Object.prototype) return value

  return Object.fromEntries(
    Object.entries(value as object)
      .filter(([key]) => !SECRET_FIELDS.has(key))
      .map(([key, child]) => [key, removeSecrets(child)])
  )
}

// Read the input the same way Blitz does, so nothing can be hidden in the superjson metadata
const readParams = (req): unknown => {
  if (req.method === "POST") {
    return deserialize({ json: req.body?.params, meta: req.body?.meta?.params })
  }
  if (!req.query?.params) return undefined
  return deserialize({
    json: parse(`${req.query.params}`),
    meta: req.query.meta ? parse(`${req.query.meta}`) : undefined,
  })
}

export const protectSecrets =
  <Req, Res, Ctx>(handler: (req: Req, res: Res, ctx: Ctx) => unknown) =>
  (req: Req, res: Res, ctx: Ctx) => {
    const response = res as any

    let refused: boolean
    try {
      refused = namesSecret(readParams(req), false)
    } catch {
      refused = true // input that can't be read can't be checked
    }
    if (refused) return response.status(400).json({ result: null, error: "Invalid request" })

    const send = response.json.bind(response)
    response.json = (body: any) =>
      send(body?.result ? { ...body, result: removeSecrets(body.result) } : body)

    return handler(req, res, ctx)
  }
