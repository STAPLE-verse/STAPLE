import { useMutation } from "@blitzjs/rpc"
import toast from "react-hot-toast"
import { FORM_ERROR } from "final-form"
import updateProjectMemberRole from "src/projectmembers/mutations/updateProjectMemberRole"

export const useAddRoleContributor = (refetch) => {
  const [updateProjectMemberRoleMutation] = useMutation(updateProjectMemberRole)

  const handleChangeRole = async (values, selectedIds, remove: boolean) => {
    try {
      await updateProjectMemberRoleMutation({
        rolesId: values.rolesId,
        projectMembersId: selectedIds,
        disconnect: remove,
      })
      await refetch()
      toast.success(remove ? "Roles removed from contributors!" : "Roles added to contributors!")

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
