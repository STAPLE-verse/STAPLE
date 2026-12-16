export type ProjectTaskView = {
  onlyMine: boolean
  hideDone: boolean
  userId: number
  // tasks this person has done their own part of
  myDoneTaskIds: number[]
  // set to the start of today to show only overdue tasks
  overdueBefore?: Date
}

// What "done" means follows the view. Among my own tasks, it is that my part is finished. Across
// the whole project, it is that the task itself has been marked complete.
export function projectTaskWhere(view: ProjectTaskView) {
  const { onlyMine, hideDone, userId, myDoneTaskIds, overdueBefore } = view
  const conditions: object[] = []
  const unfinished = onlyMine
    ? { id: { notIn: myDoneTaskIds } }
    : { status: { not: "COMPLETED" as const } }

  if (onlyMine) conditions.push({ assignedMembers: { some: { users: { some: { id: userId } } } } })

  // A finished task is not overdue, whether or not done tasks are being shown
  if (overdueBefore) conditions.push({ deadline: { lt: overdueBefore } })
  if (hideDone || overdueBefore) conditions.push(unfinished)

  return conditions
}

// The same rule for tasks that are already loaded (the board)
export function isTaskInView(
  task: { id: number; completed: boolean; deadline?: Date | null },
  { onlyMine, hideDone, myDoneTaskIds, overdueBefore }: ProjectTaskView,
  myTaskIds: number[]
) {
  if (onlyMine && !myTaskIds.includes(task.id)) return false
  if (overdueBefore && !(task.deadline && task.deadline < overdueBefore)) return false
  if (!hideDone && !overdueBefore) return true

  return onlyMine ? !myDoneTaskIds.includes(task.id) : !task.completed
}
