import { useMutation } from "@blitzjs/rpc"
import toast from "react-hot-toast"
import leaveProject from "../mutations/leaveProject"

const LeaveProject = ({
  projectId,
  color = "btn-warning",
}: {
  projectId: number
  color?: string // so it differs from whatever it sits next to
}) => {
  const [leaveProjectMutation, { isLoading }] = useMutation(leaveProject)

  const handleLeave = async () => {
    const confirmed = window.confirm(
      "Leave this project? You will lose access and be taken off its teams. Your work stays in the project, shown as Anonymous. You will need a new invitation to come back."
    )
    if (!confirmed) return

    try {
      await leaveProjectMutation({ projectId })
    } catch (error: any) {
      toast.error("Could not leave the project: " + error.message)
      return
    }

    // A fresh page load, so nothing from the project stays in memory, and replacing this entry in
    // the history so that Back doesn't return to a project that is no longer theirs
    window.location.replace("/projects")
  }

  return (
    <button type="button" className={`btn ${color}`} onClick={handleLeave} disabled={isLoading}>
      Leave Project
    </button>
  )
}

export default LeaveProject
