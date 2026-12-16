import { resolver } from "@blitzjs/rpc"
import db from "db"
import { UpdateTaskRoleSchema } from "../schemas"

import { requireManagerOf } from "src/projectprivileges/utils/requireAccess"
export default resolver.pipe(
  resolver.zod(UpdateTaskRoleSchema),
  resolver.authorize(),
  async ({ tasksId, rolesId, disconnect }, ctx) => {
    await requireManagerOf(ctx, "task", tasksId)
    const roles = rolesId?.map((id) => ({ id })) ?? []

    // One transaction, awaited: every task is saved before the page reloads, or none are
    await db.$transaction(
      tasksId.map((id) =>
        db.task.update({
          where: { id },
          data: { roles: disconnect ? { disconnect: roles } : { connect: roles } },
        })
      )
    )
  }
)
