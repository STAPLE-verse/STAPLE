import { useMutation } from "@blitzjs/rpc"
import updateTaskRole from "src/tasks/mutations/updateTaskRole"
import toast from "react-hot-toast"
import { FORM_ERROR } from "final-form"

export const useAddRoleTask = (refetch) => {
  const [updateTaskRoleMutation] = useMutation(updateTaskRole)

  const handleChangeRole = async (values, selectedIds, remove: boolean) => {
    try {
      await updateTaskRoleMutation({
        rolesId: values.rolesId,
        tasksId: selectedIds,
        disconnect: remove,
      })
      await refetch()
      toast.success(remove ? "Roles removed from tasks!" : "Roles added to tasks!")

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
