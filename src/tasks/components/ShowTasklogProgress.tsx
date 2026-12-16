import "react-circular-progressbar/dist/styles.css"
import { useTaskContext } from "./TaskContext"
import Stat from "src/core/components/Stat"
import { GetCircularProgressDisplay } from "src/core/components/GetWidgetDisplay"
import { Tooltip } from "react-tooltip"
import { ApprovalDial } from "src/tasklogs/components/ApprovalDial"

const ShowTasklogProgress = () => {
  const { task, projectMembers, taskLogProgress } = useTaskContext()

  const taskLogPercent = taskLogProgress.completed / taskLogProgress.all
  const { approved, notApproved, all } = taskLogProgress

  return (
    <>
      {" "}
      <Stat
        title="Task Progress"
        tooltipContent="Percent of contributors/teams that have finished the task"
      >
        <div className="w-20 h-20 mt-2" data-tooltip-id="progress-tooltip">
          <GetCircularProgressDisplay proportion={taskLogPercent} />
          <Tooltip
            id="progress-tooltip"
            content={`${taskLogProgress.completed} tasks out of ${taskLogProgress.all}`}
            className="z-[1099] ourtooltips"
          />
        </div>
      </Stat>
      <Stat
        title="Task Approval"
        tooltipContent="Percent approved. The ring also shows what is not approved (warning color) and pending."
      >
        <div className="w-20 h-20 mt-2" data-tooltip-id="approved-tooltip">
          <ApprovalDial approved={approved} notApproved={notApproved} all={all} />
          <Tooltip
            id="approved-tooltip"
            content={`${approved} approved, ${notApproved} not approved, ${
              all - approved - notApproved
            } pending`}
            className="z-[1099] ourtooltips"
          />
        </div>
      </Stat>
    </>
  )
}

export default ShowTasklogProgress
