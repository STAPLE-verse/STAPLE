import { useMutation } from "@blitzjs/rpc"
import toast from "react-hot-toast"
import { FORM_ERROR } from "final-form"
import updateTeamMemberRole from "src/projectmembers/mutations/updateTeamMemberRole"

export const useAddRoleTeam = (refetch) => {
  const [updateTeamMemberRoleMutation] = useMutation(updateTeamMemberRole)

  const handleChangeRole = async (values, selectedIds, remove: boolean) => {
    try {
      await updateTeamMemberRoleMutation({
        rolesId: values.rolesId,
        projectMembersId: selectedIds,
        disconnect: remove,
      })
      await refetch()
      toast.success(remove ? "Roles removed from team members!" : "Roles added to team members!")

      return true
    } catch (error: any) {
      console.error(error)
      return {
        [FORM_ERROR]: error.toString(),
      }
    }
  }

  return { handleChangeRole }
}
