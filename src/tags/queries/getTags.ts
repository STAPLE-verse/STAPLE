import { resolver } from "@blitzjs/rpc"
import { limitQuery } from "src/projectprivileges/utils/limitQuery"
import { queryShapes } from "src/projectprivileges/utils/queryShapes"
import db, { Prisma } from "db"

import { getProjectAccess } from "src/projectprivileges/utils/getProjectAccess"
type SourceType = "task" | "milestone" | "projectMember" | "all"

interface GetTagsInput {
  source?: SourceType
  where?: Prisma.TaskWhereInput | Prisma.MilestoneWhereInput | Prisma.ProjectMemberWhereInput
}

export default resolver.pipe(resolver.authorize(), async ({ source, where }: GetTagsInput, ctx) => {
  for (const shape of [queryShapes.tagTasks, queryShapes.tagMilestones, queryShapes.tagMembers]) {
    limitQuery({ where }, shape)
  }
  const access = await getProjectAccess(ctx.session.userId as number)
  const inMyProjects = { projectId: { in: access.memberProjectIds } }
  const results: any[] = []

  if (!source || source === "all" || source === "task") {
    const tasks = await db.task.findMany({
      where: {
        AND: [
          { tags: { not: Prisma.JsonNull } },
          inMyProjects,
          ...(where ? [where as Prisma.TaskWhereInput] : []),
        ],
      },
    })
    results.push(...tasks.map((t) => t.tags).flat())
  }

  if (!source || source === "all" || source === "milestone") {
    const milestones = await db.milestone.findMany({
      where: {
        AND: [
          { tags: { not: Prisma.JsonNull } },
          inMyProjects,
          ...(where ? [where as Prisma.MilestoneWhereInput] : []),
        ],
      },
    })
    results.push(...milestones.map((m) => m.tags).flat())
  }

  if (!source || source === "all" || source === "projectMember") {
    const members = await db.projectMember.findMany({
      where: {
        AND: [
          { tags: { not: Prisma.JsonNull } },
          inMyProjects,
          ...(where ? [where as Prisma.ProjectMemberWhereInput] : []),
        ],
      },
    })
    results.push(...members.map((p) => p.tags).flat())
  }

  return results.filter(Boolean)
})
