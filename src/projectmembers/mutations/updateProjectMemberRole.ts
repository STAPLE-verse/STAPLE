import { resolver } from "@blitzjs/rpc"
import db from "db"
import { UpdateProjectMemberRoleSchema } from "../schemas"

import { requireManagerOf } from "src/projectprivileges/utils/requireAccess"
export default resolver.pipe(
  resolver.zod(UpdateProjectMemberRoleSchema),
  resolver.authorize(),
  async ({ projectMembersId, rolesId, disconnect }, ctx) => {
    await requireManagerOf(ctx, "projectMember", projectMembersId)
    const roles = rolesId?.map((id) => ({ id })) ?? []

    // One transaction, awaited: every member is saved before the page reloads, or none are
    await db.$transaction(
      projectMembersId.map((id) =>
        db.projectMember.update({
          where: { id },
          data: { roles: disconnect ? { disconnect: roles } : { connect: roles } },
        })
      )
    )
  }
)
