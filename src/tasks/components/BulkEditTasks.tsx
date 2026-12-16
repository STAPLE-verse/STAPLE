import { getQueryClient, useMutation, useQuery } from "@blitzjs/rpc"
import { FORM_ERROR } from "final-form"
import { useState } from "react"
import { FormSpy } from "react-final-form"
import toast from "react-hot-toast"
import CheckboxFieldTable from "src/core/components/fields/CheckboxFieldTable"
import DateField from "src/core/components/fields/DateField"
import Form from "src/core/components/fields/Form"
import LabeledTextField from "src/core/components/fields/LabeledTextField"
import LabelSelectField from "src/core/components/fields/LabelSelectField"
import { MultiSelectProvider, useMultiSelect } from "src/core/components/fields/MultiSelectContext"
import Table from "src/core/components/Table"
import ToggleModal from "src/core/components/ToggleModal"
import getMilestones from "src/milestones/queries/getMilestones"
import getProjectMembers from "src/projectmembers/queries/getProjectMembers"
import bulkUpdateTasks from "../mutations/bulkUpdateTasks"
import getColumns from "../queries/getColumns"
import getTasks from "../queries/getTasks"
import { useBulkEditTasksColumns } from "../tables/columns/BulkEditTasksColumns"

const fieldClass = "select w-full text-primary select-primary select-bordered border-2 bg-base-300"

const nameOf = (member: any): string => {
  if (member.name) return member.name
  const user = member.users?.[0]
  return user?.firstName && user?.lastName
    ? `${user.firstName} ${user.lastName}`
    : user?.username ?? "Unknown"
}

const BulkEditContent = ({ projectId }: { projectId: number }) => {
  const [{ tasks }] = useQuery(getTasks, {
    where: { project: { id: projectId } },
    include: { container: true, milestone: true, assignedMembers: { include: { users: true } } },
    orderBy: { id: "asc" },
  })
  const [columns] = useQuery(getColumns, {
    where: { project: { id: projectId } },
    orderBy: { id: "asc" },
  })
  const [{ milestones }] = useQuery(getMilestones, {
    where: { project: { id: projectId } },
    orderBy: { id: "asc" },
  })
  const [{ projectMembers }] = useQuery(getProjectMembers, {
    where: { projectId, deleted: false },
    include: { users: true },
  })

  const [updateTasks] = useMutation(bulkUpdateTasks)
  const { selectedIds, resetSelection } = useMultiSelect()
  // a new key empties the form after saving
  const [formKey, setFormKey] = useState(0)
  const tableColumns = useBulkEditTasksColumns()

  const data = (tasks as any[]).map((task) => ({
    id: task.id,
    projectId: task.projectId,
    name: task.name,
    column: task.container?.name ?? "",
    milestone: task.milestone?.name ?? "",
    startDate: task.startDate,
    deadline: task.deadline,
    assigned: task.assignedMembers.map(nameOf).join(", "),
    tags: Array.isArray(task.tags) ? task.tags.map((tag) => tag.value).join(", ") : "",
  }))

  const options = (teams: boolean) =>
    projectMembers
      .filter((member) => Boolean(member.name) === teams)
      .map((member) => ({ id: member.id, label: nameOf(member) }))

  const handleSubmit = async (values) => {
    const tags = String(values.tags ?? "")
      .split(/[,;]/)
      .map((tag) => tag.trim())
      .filter(Boolean)
    const changes = {
      containerId: values.containerId || undefined,
      milestoneId: values.milestoneId || undefined,
      startDate: values.startDate || undefined,
      deadline: values.deadline || undefined,
      projectMembersId: values.projectMembersId?.length ? values.projectMembersId : undefined,
      teamsId: values.teamsId?.length ? values.teamsId : undefined,
      tags: tags.length ? tags : undefined,
    }

    if (selectedIds.length === 0) return { [FORM_ERROR]: "Select at least one task." }
    if (Object.values(changes).every((value) => value === undefined)) {
      return { [FORM_ERROR]: "Choose at least one change to make." }
    }

    try {
      const { count } = await updateTasks({ projectId, taskIds: selectedIds, ...changes })
      // the board and table views show these tasks too
      await getQueryClient().invalidateQueries()
      resetSelection()
      setFormKey((key) => key + 1)
      toast.success(`${count} ${count === 1 ? "task" : "tasks"} updated`)
    } catch (error: any) {
      console.error(error)
      return { [FORM_ERROR]: "The tasks could not be updated." }
    }
  }

  return (
    <div className="rounded-b-box rounded-tr-box bg-base-300 p-4">
      <p className="mb-2">
        Select tasks in the table, then choose what to change below. Anything left empty stays as it
        is. Contributors, teams, and tags are added to what each task already has.
      </p>
      <div className="overflow-x-auto">
        <Table columns={tableColumns} data={data} addPagination={true} initialPageSize={10} />
      </div>

      <div className="divider divider-primary my-6" />
      <h2 className="text-2xl mb-2">Change selected tasks ({selectedIds.length})</h2>
      <Form key={formKey} onSubmit={handleSubmit}>
        {/* one change per line */}
        <div className="flex flex-col gap-4 w-full md:w-1/2">
          <LabelSelectField
            className={fieldClass}
            name="containerId"
            label="Status:"
            options={columns}
            optionText="name"
            optionValue="id"
            disableFirstOption={false}
            emptyOptionText="No change"
          />
          <LabelSelectField
            className={fieldClass}
            name="milestoneId"
            label="Milestone:"
            options={milestones}
            optionText="name"
            optionValue="id"
            disableFirstOption={false}
            emptyOptionText="No change"
          />
          <DateField name="startDate" label="Start Date:" />
          <DateField name="deadline" label="Deadline:" />
          <ToggleModal
            buttonLabel="Add Contributor(s)"
            modalTitle="Select Contributors"
            buttonClassName="w-full"
            saveButton={true}
          >
            <div className="w-full">
              <CheckboxFieldTable name="projectMembersId" options={options(false)} />
            </div>
          </ToggleModal>
          <ToggleModal
            buttonLabel="Add Team(s)"
            modalTitle="Select Teams"
            buttonClassName="w-full"
            saveButton={true}
          >
            <div className="w-full">
              <CheckboxFieldTable name="teamsId" options={options(true)} />
            </div>
          </ToggleModal>
          <LabeledTextField
            className="input w-full text-primary input-primary input-bordered border-2 bg-base-300"
            name="tags"
            label="Add Tags (separate with commas):"
            type="text"
          />
          {/* kept in the column, clear of the help button in the bottom right corner */}
          <FormSpy subscription={{ submitting: true }}>
            {({ submitting }) => (
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                Update Tasks
              </button>
            )}
          </FormSpy>
        </div>
      </Form>
    </div>
  )
}

export const BulkEditTasks = ({ projectId }: { projectId: number }) => (
  <MultiSelectProvider>
    <BulkEditContent projectId={projectId} />
  </MultiSelectProvider>
)
