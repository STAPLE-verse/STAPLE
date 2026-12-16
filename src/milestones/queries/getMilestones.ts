import { resolver } from "@blitzjs/rpc"
import { queryShapes } from "src/projectprivileges/utils/queryShapes"
import db, { Prisma } from "db"
import { paginate } from "blitz"

import { scopeReadQuery, inMyProjects } from "src/projectprivileges/utils/scopeReadQuery"
interface GetMilestonesInput
  extends Pick<Prisma.MilestoneFindManyArgs, "where" | "orderBy" | "skip" | "take" | "include"> {}

export default resolver.pipe(
  resolver.authorize(),
  scopeReadQuery(
    queryShapes.milestones,
    async ({ where, orderBy, include, skip = 0, take }: GetMilestonesInput) => {
      if (typeof take !== "number") {
        const [milestones, count] = await Promise.all([
          db.milestone.findMany({ where, orderBy, include, skip }),
          db.milestone.count({ where }),
        ])

        return { milestones, nextPage: null, hasMore: false, count }
      }

      // TODO: in multi-tenant app, you must add validation to ensure correct tenant
      const {
        items: milestones,
        hasMore,
        nextPage,
        count,
      } = await paginate({
        skip,
        take,
        count: () => db.milestone.count({ where }),
        query: (paginateArgs) =>
          db.milestone.findMany({ ...paginateArgs, where, orderBy, include }),
      })

      return {
        milestones,
        nextPage,
        hasMore,
        count,
      }
    },
    (access) => inMyProjects(access)
  )
)
