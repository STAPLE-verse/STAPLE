import { ReactNode } from "react"
import { useParam } from "@blitzjs/next"
import { ProjectTasksColumns } from "src/tasks/tables/columns/ProjectTasksColumns"
import Table from "src/core/components/Table"
import useProjecTasksListData from "../hooks/useProjectTasksListData"
import { useQuery } from "@blitzjs/rpc"
import { Status } from "db"
import { useCurrentUser } from "src/users/hooks/useCurrentUser"
import getLatestTaskLogs from "src/tasklogs/hooks/getLatestTaskLogs"
import getMyMemberIds from "../queries/getMyMemberIds"
import { buildMyParts } from "../utils/buildMyParts"
import { MyPartContext } from "./MyPart"

export const ProjectTasksList = ({
  viewWhere,
  toolbar,
  removesWhenDone = false,
}: {
  // whether ticking your own part takes the task out of the list
  removesWhenDone?: boolean
  viewWhere: object[]
  toolbar?: ReactNode
}) => {
  const projectId = useParam("projectId", "number")
  const { tasks, fetchedTasks } = useProjecTasksListData(projectId, viewWhere)

  const currentUser = useCurrentUser()
  const [myMembers] = useQuery(getMyMemberIds, null)
  // Managers are sent everyone's logs, so pick out this person's own
  const myLogs = (fetchedTasks as any[]).flatMap((task) => {
    const mine = task.taskLogs?.filter((log) =>
      log.assignedTo?.users.some((user) => user.id === currentUser?.id)
    )
    return getLatestTaskLogs<any>(mine ?? []).map((log) => ({ log, task }))
  })
  const parts = buildMyParts(myLogs, myMembers)

  const rows = tasks.map((row) => {
    const assignments = parts[row.view.taskId]?.assignments
    const done = assignments?.filter((a) => a.log.status === Status.COMPLETED).length ?? 0
    return { ...row, myPercent: assignments ? (done / assignments.length) * 100 : null }
  })

  return (
    <div className="rounded-b-box rounded-tr-box bg-base-300 p-4">
      <div className="overflow-x-auto">
        <MyPartContext.Provider value={{ parts, hideDone: removesWhenDone }}>
          <Table
            columns={ProjectTasksColumns}
            data={rows}
            toolbar={toolbar}
            addPagination={true}
            initialPageSize={10}
            pageSizeOptions={[10, 25, 50, 100]}
          />
        </MyPartContext.Provider>
      </div>
    </div>
  )
}
