import { MyPartTasksTable } from "src/tasks/components/MyPartTasksTable"
import {
  ProjectTasksData,
  processProjectTasks,
} from "src/tasks/tables/processing/processProjectTasks"
import { Task } from "db"
import CollapseCard from "src/core/components/CollapseCard"

interface TagTaskTableProps {
  tasks: Task[]
}

export const TagTaskTable = ({ tasks }: TagTaskTableProps) => {
  const processedTasks: ProjectTasksData[] = processProjectTasks(tasks)

  return (
    <CollapseCard title="Tasks" className="mt-4">
      <div className="overflow-x-auto">
        <MyPartTasksTable rows={processedTasks} tasks={tasks} />
      </div>
    </CollapseCard>
  )
}
