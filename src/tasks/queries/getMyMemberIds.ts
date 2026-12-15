import { resolver } from "@blitzjs/rpc"
import db from "db"

// The signed-in person's own member row in each of their projects (not their teams). This is who a
// task log records as having completed something.
export default resolver.pipe(resolver.authorize(), async (_: null, ctx) => {
  return db.projectMember.findMany({
    where: { name: null, users: { some: { id: ctx.session.userId! } } },
    select: { id: true, projectId: true },
  })
})
