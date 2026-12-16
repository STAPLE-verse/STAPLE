import { resolver } from "@blitzjs/rpc"
import db from "db"
import { z } from "zod"
import { requireProjectManager } from "src/projectprivileges/utils/requireAccess"

const roles = { select: { id: true, name: true } }

// The project's tasks and people with their roles, for viewing the project by role
export default resolver.pipe(
  resolver.zod(z.object({ projectId: z.number() })),
  resolver.authorize(),
  async ({ projectId }, ctx) => {
    await requireProjectManager(ctx, projectId)

    const [tasks, members] = await Promise.all([
      db.task.findMany({
        where: { projectId },
        select: {
          id: true,
          name: true,
          status: true,
          container: { select: { name: true } },
          roles,
        },
        orderBy: { id: "asc" },
      }),
      // people only: a team has a name
      db.projectMember.findMany({
        where: { projectId, deleted: false, name: null },
        select: {
          id: true,
          users: { select: { id: true, username: true, firstName: true, lastName: true } },
          roles,
        },
        orderBy: { id: "asc" },
      }),
    ])

    return { tasks, members }
  }
)
