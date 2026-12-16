import { NotFoundError } from "blitz"
import { resolver } from "@blitzjs/rpc"
import { queryShapes } from "src/projectprivileges/utils/queryShapes"
import db, { ProjectPrivilege, Prisma } from "db"

import { scopeReadQuery, inMyProjects } from "src/projectprivileges/utils/scopeReadQuery"
interface GetProjectPrivilegeInput
  extends Pick<Prisma.ProjectPrivilegeFindFirstArgs, "where" | "include"> {}

export default resolver.pipe(
  resolver.authorize(),
  scopeReadQuery(
    queryShapes.projectPrivilege,
    async ({ where, include }: GetProjectPrivilegeInput) => {
      const projectPrivilege = await db.projectPrivilege.findFirst({ where, include })

      if (!projectPrivilege) throw new NotFoundError()

      return projectPrivilege as ProjectPrivilege
    },
    (access) => inMyProjects(access)
  )
)
