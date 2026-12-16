import { RoleTeamAssignData } from "../columns/RoleTeamTableColumns"

// Roles are held by the members, so a team shows the ones that all of its members have
export function processRoleTeamAssign(teams, contributors): RoleTeamAssignData[] {
  const rolesByUser = new Map<number, { id: number; name: string }[]>(
    contributors.map((contributor) => [contributor.users[0]?.id, contributor.roles])
  )

  return teams.map((team) => {
    const memberRoles = team.users.map((user) => rolesByUser.get(user.id) ?? [])
    const shared = (memberRoles[0] ?? []).filter((role) =>
      memberRoles.every((roles) => roles.some((other) => other.id === role.id))
    )

    return {
      id: team.id,
      projectId: team.projectId,
      name: team.name,
      members: team.users
        .map((user) => (user.firstName ? `${user.firstName} ${user.lastName}` : user.username))
        .join(", "),
      sharedRoleNames: shared.map((role) => role.name).join(", "),
    }
  })
}
