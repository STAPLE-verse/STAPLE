import { ReactNode } from "react"
import { useParam } from "@blitzjs/next"
import useProjecTasksListData from "../hooks/useProjectTasksListData"
import { MyPartTasksTable } from "./MyPartTasksTable"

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

  return (
    <div className="rounded-b-box rounded-tr-box bg-base-300 p-4">
      <div className="overflow-x-auto">
        <MyPartTasksTable
          rows={tasks}
          tasks={fetchedTasks}
          hideDone={removesWhenDone}
          toolbar={toolbar}
          initialPageSize={10}
          pageSizeOptions={[10, 25, 50, 100]}
        />
      </div>
    </div>
  )
}
