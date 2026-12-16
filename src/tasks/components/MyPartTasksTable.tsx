import { ReactNode } from "react"
import { useQuery } from "@blitzjs/rpc"
import { Status } from "db"
import Table from "src/core/components/Table"
import { useCurrentUser } from "src/users/hooks/useCurrentUser"
import getLatestTaskLogs from "src/tasklogs/hooks/getLatestTaskLogs"
import getMyMemberIds from "../queries/getMyMemberIds"
import { ProjectTasksColumns } from "../tables/columns/ProjectTasksColumns"
import { ProjectTasksData } from "../tables/processing/processProjectTasks"
import { buildMyParts } from "../utils/buildMyParts"
import { MyPartContext } from "./MyPart"

// The project task table, with the My Part column filled in. Use this rather than showing
// ProjectTasksColumns in a plain Table, which leaves that column blank.
export const MyPartTasksTable = ({
  rows,
  tasks,
  hideDone = false,
  toolbar,
  initialPageSize,
  pageSizeOptions,
}: {
  rows: ProjectTasksData[]
  // the fetched tasks behind the rows, with their form and each log's assignee and users
  tasks: any[]
  // whether ticking your own part takes the task out of the list
  hideDone?: boolean
  toolbar?: ReactNode
  initialPageSize?: number
  pageSizeOptions?: number[]
}) => {
  const currentUser = useCurrentUser()
  const [myMembers] = useQuery(getMyMemberIds, null)
  // Managers are sent everyone's logs, so pick out this person's own
  const myLogs = tasks.flatMap((task) => {
    const mine = task.taskLogs?.filter((log) =>
      log.assignedTo?.users.some((user) => user.id === currentUser?.id)
    )
    return getLatestTaskLogs<any>(mine ?? []).map((log) => ({ log, task }))
  })
  const parts = buildMyParts(myLogs, myMembers)

  const data = rows.map((row) => {
    const assignments = parts[row.view.taskId]?.assignments
    const done = assignments?.filter((a) => a.log.status === Status.COMPLETED).length ?? 0
    return { ...row, myPercent: assignments ? (done / assignments.length) * 100 : null }
  })

  return (
    <MyPartContext.Provider value={{ parts, hideDone }}>
      <Table
        columns={ProjectTasksColumns}
        data={data}
        toolbar={toolbar}
        addPagination={true}
        initialPageSize={initialPageSize}
        pageSizeOptions={pageSizeOptions}
      />
    </MyPartContext.Provider>
  )
}
