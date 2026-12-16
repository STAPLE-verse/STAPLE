import { resolver } from "@blitzjs/rpc"
import db from "db"
import moment from "moment"
import { getDoneTaskIds } from "../utils/getDoneTaskIds"

import { getProjectAccess } from "src/projectprivileges/utils/getProjectAccess"
import { hideOthersResponses } from "src/projectprivileges/utils/hideOthersResponses"
export default resolver.pipe(resolver.authorize(), async (_, ctx) => {
  const today = moment().startOf("day")
  const currentUser = ctx.session.userId // Get the current userId

  // Step 1: Fetch tasks assigned to the current user
  const mine = { users: { some: { id: currentUser! } } }
  const assignedTasks = await db.task.findMany({
    // not the memberships they have left or been removed from
    where: { assignedMembers: { some: { ...mine, deleted: false } } },
    include: {
      taskLogs: true, // Include all task logs for each task
      project: true, // Optionally include the project
    },
  })

  // Step 2: Drop the tasks this person has done their part of, whatever others have done
  const myTaskLogs = await db.taskLog.findMany({ where: { assignedTo: mine } })
  const doneTaskIds = new Set(getDoneTaskIds(myTaskLogs))
  const openTasks = assignedTasks.filter((task) => !doneTaskIds.has(task.id))

  // Step 3: Categorize by deadline
  const upcomingTasks = openTasks
    .filter((task) => task.deadline && moment(task.deadline).isSameOrAfter(today, "day"))
    .slice(0, 3) // Limit to top 3

  const pastDueTasks = openTasks
    .filter((task) => task.deadline && moment(task.deadline).isBefore(today, "minute"))
    .slice(0, 3) // Limit to top 3

  // A task's logs include the other assignees' logs, so blank anyone else's responses
  const access = await getProjectAccess(currentUser as number)
  return hideOthersResponses({ upcomingTasks, pastDueTasks }, currentUser as number, access)
})
