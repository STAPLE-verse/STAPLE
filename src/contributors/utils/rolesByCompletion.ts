// The roles on a contributor's tasks, split by whether they have finished each task. A role on
// both a finished and an unfinished task is listed under both.
export const rolesByCompletion = (
  tasks: { id: number; roles?: { name: string }[] }[],
  latestLogs: { taskId: number; status: string }[]
) => {
  const done = new Set(
    latestLogs.filter((log) => log.status === "COMPLETED").map((log) => log.taskId)
  )
  const rolesOf = (completed: boolean) =>
    Array.from(
      new Set(
        tasks
          .filter((task) => done.has(task.id) === completed)
          .flatMap((task) => (task.roles ?? []).map((role) => role.name))
      )
    ).sort()

  return { completed: rolesOf(true), uncompleted: rolesOf(false) }
}
