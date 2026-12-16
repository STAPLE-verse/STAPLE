import { useState } from "react"
import Modal from "src/core/components/Modal"
import { InformationCircleIcon } from "@heroicons/react/24/outline"
import { Tooltip } from "react-tooltip"
import { AddRoleForm } from "src/roles/components/AddRoleForm"
import { RoleIdsFormSchema } from "src/roles/schemas"
import { useMultiSelect } from "../../core/components/fields/MultiSelectContext"
import { useAddRoleContributor } from "../hooks/useAddRoleContributor"
import { useAddRoleTask } from "../hooks/useAddRoleTask"
import { useAddRoleTeam } from "../hooks/useAddRoleTeam"

export const AddRoleModal = ({ rows, projectId, refetch, type }) => {
  // Which change the modal is making; null when it is closed
  const [action, setAction] = useState<"add" | "remove" | null>(null)
  const remove = action === "remove"

  const { selectedIds, resetSelection } = useMultiSelect()

  const closeModal = () => {
    resetSelection() // Reset the checkboxes when the modal is closed
    setAction(null)
  }

  // Handle form submission
  const { handleChangeRole: handleContributorRole } = useAddRoleContributor(refetch)
  const { handleChangeRole: handleTaskRole } = useAddRoleTask(refetch)
  const { handleChangeRole: handleTeamRole } = useAddRoleTeam(refetch)

  // Select the appropriate handler based on roleType
  const handleChangeRole = {
    contributor: handleContributorRole,
    task: handleTaskRole,
    team: handleTeamRole,
  }[type]

  const onSubmit = async (values) => {
    const result = await handleChangeRole(values, selectedIds, remove)
    if (result !== true) return result // show the error on the form
    closeModal()
  }

  const disabled = rows.length < 1 || selectedIds.length < 1

  return (
    <>
      <div className="flex gap-2">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setAction("remove")}
          disabled={disabled}
        >
          Remove Roles
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setAction("add")}
          disabled={disabled}
        >
          Add Roles{selectedIds.length > 0 && ` (${selectedIds.length} selected)`}
        </button>
      </div>
      <Modal open={action !== null} size="w-7/8 max-w-xl">
        <div>
          <h1 className="flex justify-center items-center gap-2 mb-2 text-3xl">
            {remove ? "Remove Roles" : "Add Roles"}
            <InformationCircleIcon
              className="h-6 w-6 stroke-2 text-info"
              data-tooltip-id="add-roles-tooltip"
            />
            <Tooltip
              id="add-roles-tooltip"
              content={
                type === "team"
                  ? `The roles you tick are ${
                      remove ? "removed from" : "added to"
                    } every current member of the selected teams.`
                  : remove
                  ? "The roles you tick are removed from everything you selected. Other roles are kept."
                  : "The roles you tick are added to everything you selected. Existing roles are kept."
              }
              className="z-[1099] ourtooltips"
            />
          </h1>
          <div className="flex justify-start mt-4">
            <AddRoleForm
              projectId={projectId}
              schema={RoleIdsFormSchema}
              submitText={remove ? "Remove Roles" : "Add Roles"}
              cancelText="Close"
              className="flex flex-col w-full"
              onSubmit={onSubmit}
              initialValues={{ rolesId: [] }}
              onCancel={closeModal}
            />
          </div>
        </div>
      </Modal>
    </>
  )
}
