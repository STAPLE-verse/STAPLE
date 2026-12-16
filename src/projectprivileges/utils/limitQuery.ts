import { NotFoundError } from "blitz"
import { Prisma } from "@prisma/client"

// Some queries take `include`, `where` and `orderBy` from the browser. Narrowing which rows a
// query starts from is not enough: from a row you may see, relations lead to rows you may not
// (a task's member, that person's user account, all of their other projects). So each query
// names the relations it may follow, and everything else is refused.

export type Relations = { [relation: string]: Relations }

export type QueryShape = { model: Prisma.ModelName; relations: Relations }

const fieldsByModel = new Map(
  Prisma.dmmf.datamodel.models.map((model) => [
    model.name,
    new Map(model.fields.map((field) => [field.name, field])),
  ])
)

const walk = (model: string, value: unknown, allowed: Relations): void => {
  if (Array.isArray(value)) {
    value.forEach((item) => walk(model, item, allowed))
    return
  }
  if (!value || typeof value !== "object" || value instanceof Date) return
  // Anything else unusual (a Map, say) could hide keys from this check
  if (Object.getPrototypeOf(value) !== Object.prototype) throw new NotFoundError()

  for (const [key, child] of Object.entries(value)) {
    const field = fieldsByModel.get(model)!.get(key)
    if (!field) {
      // AND, OR, some, every, include, select, where and so on: still the same model
      walk(model, child, allowed)
    } else if (field.kind === "object") {
      if (!Object.prototype.hasOwnProperty.call(allowed, key)) throw new NotFoundError()
      walk(field.type, child, allowed[key]!)
    }
    // otherwise an ordinary column, which leads nowhere
  }
}

// Throws unless the query only follows the relations listed in `shape`
export function limitQuery(
  input: { where?: unknown; include?: unknown; orderBy?: unknown } | null | undefined,
  { model, relations }: QueryShape
): void {
  for (const part of [input?.where, input?.include, input?.orderBy]) {
    walk(model, part, relations)
  }
}
