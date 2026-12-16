import { resolver } from "@blitzjs/rpc"
import { limitQuery } from "src/projectprivileges/utils/limitQuery"
import { queryShapes } from "src/projectprivileges/utils/queryShapes"
import db, { Prisma } from "db"

import { requireProjectMember } from "src/projectprivileges/utils/requireAccess"
interface GetProjectManagerUserIdsInput
  extends Pick<Prisma.ProjectPrivilegeFindManyArgs, "orderBy"> {
  projectId: number
}

export default resolver.pipe(
  resolver.authorize(),
  async ({ projectId, orderBy }: GetProjectManagerUserIdsInput, ctx): Promise<number[]> => {
    await requireProjectMember(ctx, projectId)
    limitQuery({ orderBy }, queryShapes.projectPrivilege)
    const projectManagers = await db.projectPrivilege.findMany({
      where: {
        projectId: projectId,
        privilege: "PROJECT_MANAGER",
      },
      select: {
        userId: true, // Only select userId
      },
      orderBy,
    })

    // Extract user IDs from the results and return them as an array
    return projectManagers.map((manager) => manager.userId)
  }
)
