import { TaskWithRoles } from "src/core/types"

export const roleDistribution = (
  tasks: TaskWithRoles[]
): { label: string; value: number; color: string }[] => {
  if (tasks.length === 0) {
    return [] // Return an empty array if there are no tasks
  }

  const roleCount: Record<string, number> = {}

  tasks.forEach((task) => {
    if (task.roles && task.roles.length > 0) {
      task.roles.forEach((role) => {
        const roleName = role.name
        roleCount[roleName] = (roleCount[roleName] || 0) + 1
      })
    }
  })

  const counts = Object.entries(roleCount)

  return counts.map(([role, count], index) => ({
    label: role,
    value: count,
    color: roleShade(index, counts.length),
  }))
}

// One color per role, all shades of the theme's primary color: each step mixes in more of the text
// color, so the shades stay visible in light and dark themes
export const roleShade = (index: number, total: number): string => {
  const mix = Math.round((index / Math.max(total - 1, 1)) * 75)
  return `color-mix(in oklab, oklch(var(--p)), oklch(var(--bc)) ${mix}%)`
}
