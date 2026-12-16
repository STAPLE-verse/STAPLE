import { resolver } from "@blitzjs/rpc"
import { limitQuery } from "src/projectprivileges/utils/limitQuery"
import { queryShapes } from "src/projectprivileges/utils/queryShapes"
import db, { Prisma } from "db"

import { requireProjectMember } from "src/projectprivileges/utils/requireAccess"
interface GetProjectManagersInput
  extends Pick<Prisma.ProjectPrivilegeFindManyArgs, "orderBy" | "include"> {
  projectId: number
}

export default resolver.pipe(
  resolver.authorize(),
  async ({ projectId, orderBy, include }: GetProjectManagersInput, ctx) => {
    limitQuery({ orderBy, include }, queryShapes.projectManagers)
    await requireProjectMember(ctx, projectId)
    const projectManagers = await db.projectPrivilege.findMany({
      where: {
        projectId: projectId,
        privilege: "PROJECT_MANAGER",
      },
      orderBy,
      include,
    })

    return projectManagers
  }
)
