import CompleteToggle from "./CompleteToggle"
import { useParam } from "@blitzjs/next"
import { CompletedAs } from "db"
import { useCurrentContributor } from "src/contributors/hooks/useCurrentContributor"
import { eventBus } from "src/core/utils/eventBus"

export const TaskLogToggle = ({
  taskLog,
  refetchTaskData,
}: {
  taskLog: any
  refetchTaskData?: () => Promise<void>
}) => {
  const projectId = useParam("projectId", "number")
  const { projectMember: currentProjectMember } = useCurrentContributor(projectId)

  return (
    // keyed, so the switch never keeps another row's position after sorting or filtering
    <div key={taskLog.id} className="flex justify-center">
      <CompleteToggle
        taskLog={taskLog}
        completedById={currentProjectMember!.id}
        completedAs={taskLog.assignedTo?.name ? CompletedAs.TEAM : CompletedAs.INDIVIDUAL}
        refetchTaskData={refetchTaskData}
        onSaved={() => eventBus.emit("taskLogUpdated")}
      />
    </div>
  )
}
