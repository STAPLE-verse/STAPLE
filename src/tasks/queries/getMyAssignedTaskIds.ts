import { resolver } from "@blitzjs/rpc"
import db from "db"
import { z } from "zod"

export default resolver.pipe(
  resolver.zod(z.object({ projectId: z.number() })),
  resolver.authorize(),
  async ({ projectId }, ctx) => {
    const tasks = await db.task.findMany({
      where: {
        projectId,
        assignedMembers: { some: { users: { some: { id: ctx.session.userId! } } } },
      },
      select: { id: true },
    })

    return tasks.map((task) => task.id)
  }
)
