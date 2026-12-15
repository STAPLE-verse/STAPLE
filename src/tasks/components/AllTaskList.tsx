import { myReadStatus } from "src/comments/utils/myReadStatus"
import { useCurrentUser } from "src/users/hooks/useCurrentUser"
import { usePaginatedQuery, useQuery } from "@blitzjs/rpc"
import getTasks from "src/tasks/queries/getTasks"
import getLatestTaskLogs from "src/tasklogs/hooks/getLatestTaskLogs"
import { processAllTasks } from "../tables/processing/processAllTasks"
import Table from "src/core/components/Table"
import { AllTasksColumns } from "../tables/columns/AllTasksColumns"
import { TaskLogWithTaskProjectAndComments } from "src/core/types"
import Card from "src/core/components/Card"
import { useHideDoneTasks } from "../hooks/useHideDoneTasks"
import { FilterToggle, ShowDoneTasksToggle } from "./ShowDoneTasksToggle"
import { useState } from "react"
import moment from "moment"
import getMyMemberIds from "../queries/getMyMemberIds"
import { MyPartContext, MyTaskPart } from "./MyPart"

type TaskWithLogs = TaskLogWithTaskProjectAndComments["task"] & {
  taskLogs: TaskLogWithTaskProjectAndComments[]
}

export const AllTasksList = () => {
  const currentUser = useCurrentUser()
  const { hideDone, setHideDone, hiddenTaskIds } = useHideDoneTasks()
  const [overdueOnly, setOverdueOnly] = useState(false)
  const [unreadOnly, setUnreadOnly] = useState(false)

  // Every task is loaded and the table does the filtering, sorting and paging. Completion, approval
  // and comment counts are worked out here, so a page-at-a-time query could not filter or sort them.
  const [{ tasks }] = usePaginatedQuery(getTasks, {
    where: {
      id: { notIn: hiddenTaskIds },
      taskLogs: {
        some: {
          assignedTo: {
            users: {
              some: { id: currentUser?.id },
            },
          },
        },
      },
    },
    include: {
      project: true,
      formVersion: true,
      taskLogs: {
        where: {
          assignedTo: {
            users: {
              some: { id: currentUser?.id },
            },
          },
        },
        include: {
          assignedTo: {
            include: {
              users: true,
            },
          },
          comments: {
            include: {
              commentReadStatus: {
                ...myReadStatus(currentUser?.id),
                include: {
                  projectMember: {
                    include: {
                      users: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    orderBy: { id: "asc" },
  })

  const typedTasks = tasks as TaskWithLogs[]
  const taskLogs: TaskLogWithTaskProjectAndComments[] = typedTasks.flatMap((task) => {
    const { taskLogs: taskLogsForTask, ...taskWithoutLogs } = task
    return taskLogsForTask.map((log) => ({
      ...log,
      task: taskWithoutLogs,
    }))
  })

  // process those logs to get the latest one for each task-projectmemberId
  const latestLogs = getLatestTaskLogs<TaskLogWithTaskProjectAndComments>(taskLogs)

  // process both sets so that comment counts use original taskLogs (first log for each person-task combo)
  const processedTasks = processAllTasks(latestLogs, taskLogs)

  // What the My Part column needs, kept out of the rows so that search does not look through it
  const [myMembers] = useQuery(getMyMemberIds, null)
  const parts: Record<number, MyTaskPart> = {}
  latestLogs.forEach((log) => {
    const task = log.task as TaskLogWithTaskProjectAndComments["task"] & {
      formVersion?: { schema: unknown; uiSchema: unknown } | null
    }
    const part = (parts[log.taskId] ??= {
      taskName: task.name,
      completedById: myMembers.find((member) => member.projectId === task.projectId)?.id,
      form: task.formVersion ?? undefined,
      assignments: [],
    })
    const assignedTo = (log as { assignedTo?: { name: string | null } }).assignedTo
    part.assignments.push({ log, teamName: assignedTo?.name ?? null })
  })

  // Overdue as on the dashboard: due before today, with my part still unfinished
  const today = moment().startOf("day")
  const shownTasks = processedTasks.filter(
    (task) =>
      (!overdueOnly ||
        (task.completion < 100 && !!task.deadline && moment(task.deadline).isBefore(today))) &&
      (!unreadOnly || task.newCommentsCount.countTotal > 0)
  )

  return (
    <Card title="">
      <div className="overflow-y-auto">
        <MyPartContext.Provider value={{ parts, hideDone }}>
          <Table
            columns={AllTasksColumns}
            data={shownTasks}
            addPagination={true}
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
            toolbar={
              <>
                <FilterToggle
                  label="Overdue"
                  tooltip="Show only tasks past their due date that you have not finished"
                  checked={overdueOnly}
                  onChange={setOverdueOnly}
                />
                <FilterToggle
                  label="Unread"
                  tooltip="Show only tasks with comments you have not read"
                  checked={unreadOnly}
                  onChange={setUnreadOnly}
                />
                <ShowDoneTasksToggle
                  hideDone={hideDone}
                  onChange={setHideDone}
                  tooltip="Include tasks where you have finished your part"
                />
              </>
            }
          />
        </MyPartContext.Provider>
        <span className="italic">
          Note: This list only shows comment notifications for tasks that are explicitly assigned to
          you. If you are a project manager but not assigned to a task, you will not see its comment
          notifications here. Those comments will appear on the main dashboard and project task page
          instead.
        </span>
      </div>
    </Card>
  )
}
