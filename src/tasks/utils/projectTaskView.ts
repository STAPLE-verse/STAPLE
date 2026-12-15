export type ProjectTaskView = {
  onlyMine: boolean
  hideDone: boolean
  userId: number
  // tasks this person has done their own part of
  myDoneTaskIds: number[]
}

// What "done" means follows the view. Among my own tasks, it is that my part is finished. Across
// the whole project, it is that the task itself has been marked complete.
export function projectTaskWhere({ onlyMine, hideDone, userId, myDoneTaskIds }: ProjectTaskView) {
  const conditions: object[] = []

  if (onlyMine) conditions.push({ assignedMembers: { some: { users: { some: { id: userId } } } } })

  if (hideDone) {
    conditions.push(
      onlyMine ? { id: { notIn: myDoneTaskIds } } : { status: { not: "COMPLETED" as const } }
    )
  }

  return conditions
}

// The same rule for tasks that are already loaded (the board)
export function isTaskInView(
  task: { id: number; completed: boolean },
  { onlyMine, hideDone, myDoneTaskIds }: ProjectTaskView,
  myTaskIds: number[]
) {
  if (onlyMine && !myTaskIds.includes(task.id)) return false
  if (!hideDone) return true

  return onlyMine ? !myDoneTaskIds.includes(task.id) : !task.completed
}
