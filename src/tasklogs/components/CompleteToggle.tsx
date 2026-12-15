import { useMutation } from "@blitzjs/rpc"
import { Status, CompletedAs } from "db"
import { useState } from "react"
import { useTaskContext } from "src/tasks/components/TaskContext"
import updateTaskLog from "../mutations/updateTaskLog"

const CompleteToggle = ({
  taskLog,
  completedById,
  completedAs,
  refetchTaskData: propRefetchTaskData,
  onSaved,
}: {
  taskLog: any
  completedById: number
  completedAs: CompletedAs
  refetchTaskData?: () => Promise<void>
  onSaved?: () => void
}) => {
  const [updateTaskLogMutation] = useMutation(updateTaskLog)

  let contextRefetchTaskData: (() => Promise<void>) | undefined
  try {
    const context = useTaskContext()
    contextRefetchTaskData = async () => {
      await context.refetchTaskData()
    }
  } catch (error) {
    // context not available
  }

  // Handle assignment status
  const handleAssignmentStatusToggle = async () => {
    const newChecked = isChecked ? false : true
    const newStatus = newChecked ? Status.COMPLETED : Status.NOT_COMPLETED

    await updateTaskLogMutation({
      id: taskLog.id,
      status: newStatus,
      completedById: completedById,
      completedAs: completedAs as CompletedAs,
    })

    setIsChecked(newChecked)
    await (contextRefetchTaskData?.() ?? propRefetchTaskData?.())
    onSaved?.()
  }

  const [isChecked, setIsChecked] = useState(taskLog.status === Status.COMPLETED)

  if (!taskLog) return <p>Loading...</p>

  return (
    <input
      type="checkbox"
      className="toggle toggle-success"
      aria-label="Completed"
      title={isChecked ? "Mark as not completed" : "Mark as completed"}
      checked={isChecked}
      onChange={handleAssignmentStatusToggle}
    />
  )
}

export default CompleteToggle
