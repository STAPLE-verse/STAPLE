type Role = { id: number; name: string }
type User = { id: number; username: string; firstName: string | null; lastName: string | null }
type Member = { id: number; users: User[]; roles: Role[] }
type Task = {
  id: number
  name: string
  status: string
  container: { name: string }
  roles: Role[]
}

const personName = (user: User) =>
  user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.username

const roleNames = (roles: Role[]) => roles.map((role) => role.name).join(", ")

// Every role in use anywhere in the project, by name
export function rolesInUse(tasks: Task[], members: Member[]): Role[] {
  const found = new Map<number, Role>()
  for (const item of [...tasks, ...members]) {
    for (const role of item.roles) found.set(role.id, role)
  }
  return Array.from(found.values()).sort((a, b) => a.name.localeCompare(b.name))
}

// The tasks and people under one role. Teams are left out: roles are held by their members.
export function groupByRole(roleId: number, tasks: Task[], members: Member[]) {
  const hasRole = (item: { roles: Role[] }) => item.roles.some((role) => role.id === roleId)

  return {
    tasks: tasks.filter(hasRole).map((task) => ({
      id: task.id,
      name: task.name,
      container: task.container.name,
      complete: task.status === "COMPLETED" ? "Yes" : "No",
      roles: roleNames(task.roles),
    })),
    people: members.filter(hasRole).map((person) => ({
      id: person.id,
      name: person.users.map(personName).join(", "),
      roles: roleNames(person.roles),
    })),
  }
}
