import { resolver } from "@blitzjs/rpc"
import { queryShapes } from "src/projectprivileges/utils/queryShapes"
import db, { Prisma } from "db"
import { Form, FormVersion } from "db"
import { paginate } from "blitz"

import { scopeReadQuery } from "src/projectprivileges/utils/scopeReadQuery"
export type FormFolder = { id: number; name: string }

export interface FormWithFormVersion extends Form {
  formVersion: FormVersion | null
  folder: FormFolder | null
  _count?: { versions: number }
}

interface GetFormInput
  extends Pick<Prisma.FormFindManyArgs, "where" | "orderBy" | "include" | "skip" | "take"> {}

const includeLatestVersion = (include?: Prisma.FormInclude | null) =>
  include === null
    ? undefined
    : {
        ...(include ?? {}),
        versions: {
          orderBy: [{ version: "desc" as const }],
          take: 1,
        },
        folder: { select: { id: true, name: true } },
        _count: {
          select: {
            versions: {
              where: {
                OR: [{ tasks: { some: {} } }, { projects: { some: {} } }],
              },
            },
          },
        },
      }

const mapForms = (
  fetchedForms: (Form & { versions?: FormVersion[]; folder?: FormFolder | null })[]
): FormWithFormVersion[] => {
  return fetchedForms.map((form) => ({
    ...form,
    formVersion: form.versions?.[0] || null,
    folder: form.folder ?? null,
  }))
}

export default resolver.pipe(
  resolver.authorize(),
  scopeReadQuery(
    queryShapes.forms,
    async ({ where, orderBy, include, skip = 0, take }: GetFormInput) => {
      if (typeof take !== "number") {
        const [fetchedForms, count] = await Promise.all([
          db.form.findMany({
            where,
            orderBy,
            include: includeLatestVersion(include),
            skip,
          }),
          db.form.count({ where }),
        ])

        return {
          forms: mapForms(fetchedForms),
          nextPage: null,
          hasMore: false,
          count,
        }
      }

      const {
        items: fetchedForms,
        hasMore,
        nextPage,
        count,
      } = await paginate({
        skip,
        take,
        count: () => db.form.count({ where }),
        query: (paginateArgs) =>
          db.form.findMany({
            ...paginateArgs,
            where,
            orderBy,
            include: includeLatestVersion(include),
          }),
      })

      return {
        forms: mapForms(fetchedForms),
        nextPage,
        hasMore,
        count,
      }
    },
    (_access, userId) => ({ userId })
  )
)
