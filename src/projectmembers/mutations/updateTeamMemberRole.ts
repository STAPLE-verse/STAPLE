import { resolver } from "@blitzjs/rpc"
import db from "db"
import { UpdateProjectMemberRoleSchema } from "../schemas"

import { requireManagerOf } from "src/projectprivileges/utils/requireAccess"

// Adds or removes roles on the own contributor record of everyone currently in the teams.
// The team itself and its tasks are not changed. projectMembersId holds the team ids.
export default resolver.pipe(
  resolver.zod(UpdateProjectMemberRoleSchema),
  resolver.authorize(),
  async ({ projectMembersId, rolesId, disconnect }, ctx) => {
    await requireManagerOf(ctx, "projectMember", projectMembersId)
    const roles = rolesId?.map((id) => ({ id })) ?? []

    const teams = await db.projectMember.findMany({
      where: { id: { in: projectMembersId }, name: { not: null } },
      select: { projectId: true, users: { select: { id: true } } },
    })
    if (teams.length === 0) return

    const members = await db.projectMember.findMany({
      where: {
        name: null,
        deleted: false,
        // matched team by team, so nobody is picked up in a project their team is not in
        OR: teams.map((team) => ({
          projectId: team.projectId,
          users: { some: { id: { in: team.users.map((user) => user.id) } } },
        })),
      },
      select: { id: true },
    })

    await db.$transaction(
      members.map(({ id }) =>
        db.projectMember.update({
          where: { id },
          data: { roles: disconnect ? { disconnect: roles } : { connect: roles } },
        })
      )
    )
  }
)
