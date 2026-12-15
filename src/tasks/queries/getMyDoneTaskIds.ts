import { resolver } from "@blitzjs/rpc"
import db from "db"
import { getDoneTaskIds } from "../utils/getDoneTaskIds"

export default resolver.pipe(resolver.authorize(), async (_: null, ctx) => {
  const myTaskLogs = await db.taskLog.findMany({
    where: { assignedTo: { users: { some: { id: ctx.session.userId! } } } },
  })

  return getDoneTaskIds(myTaskLogs)
})
