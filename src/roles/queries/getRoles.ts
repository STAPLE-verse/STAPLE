import { paginate } from "blitz"
import { resolver } from "@blitzjs/rpc"
import { queryShapes } from "src/projectprivileges/utils/queryShapes"
import db, { Prisma } from "db"

import { andWhere, inMyProjects, scopeReadQuery } from "src/projectprivileges/utils/scopeReadQuery"
interface GetRolesInput
  extends Pick<Prisma.RoleFindManyArgs, "where" | "orderBy" | "skip" | "take" | "include"> {}

export default resolver.pipe(
  resolver.authorize(),
  scopeReadQuery(
    queryShapes.roles,
    async ({ where, orderBy, skip = 0, take, include }: GetRolesInput, access) => {
      // A role is used across projects, so only return its members from the caller's own
      const members = include?.projectMembers
      const limitedInclude = members
        ? {
            ...include,
            projectMembers: {
              ...(members === true ? {} : members),
              where: andWhere(members === true ? undefined : members.where, inMyProjects(access)),
            },
          }
        : include
      if (typeof take !== "number") {
        const [roles, count] = await Promise.all([
          db.role.findMany({
            where,
            orderBy,
            include: limitedInclude,
            skip,
          }),
          db.role.count({ where }),
        ])

        return { roles, nextPage: null, hasMore: false, count }
      }

      // TODO: in multi-tenant app, you must add validation to ensure correct tenant
      const {
        items: roles,
        hasMore,
        nextPage,
        count,
      } = await paginate({
        skip,
        take,
        count: () => db.role.count({ where }),
        query: (paginateArgs) =>
          db.role.findMany({
            ...paginateArgs,
            where,
            orderBy,
            include: limitedInclude,
          }),
      })

      return {
        roles,
        nextPage,
        hasMore,
        count,
      }
    },
    (access, userId) => ({ OR: [{ userId }, { projectId: { in: access.memberProjectIds } }] })
  )
)
