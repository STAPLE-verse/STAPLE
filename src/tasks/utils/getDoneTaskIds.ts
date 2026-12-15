import { Status, TaskLog } from "db"
import getLatestTaskLogs from "src/tasklogs/hooks/getLatestTaskLogs"

// The tasks that are done as far as one person is concerned. Pass only the logs of that person's
// own assignments (individual and team): a task is done when the latest log of each is completed,
// whatever the other people on the task have done.
export function getDoneTaskIds(myTaskLogs: TaskLog[]): number[] {
  const latestLogs = getLatestTaskLogs(myTaskLogs)
  const unfinished = new Set(
    latestLogs.filter((log) => log.status !== Status.COMPLETED).map((log) => log.taskId)
  )

  return Array.from(new Set(latestLogs.map((log) => log.taskId))).filter(
    (taskId) => !unfinished.has(taskId)
  )
}
