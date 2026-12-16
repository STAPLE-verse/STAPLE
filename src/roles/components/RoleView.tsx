import { useState } from "react"
import { useQuery } from "@blitzjs/rpc"
import { Routes, useParam } from "@blitzjs/next"
import { createColumnHelper } from "@tanstack/react-table"
import CollapseCard from "src/core/components/CollapseCard"
import Table from "src/core/components/Table"
import getRoleView from "../queries/getRoleView"
import { groupByRole, rolesInUse } from "../utils/groupByRole"
import { NameButton } from "./NameButton"

type Found = ReturnType<typeof groupByRole>

// The name column is the same width in both tables; the others share the rest
const tableClasses = { table: "table table-fixed [&_th:first-child]:w-72" }

const taskColumn = createColumnHelper<Found["tasks"][number]>()
const personColumn = createColumnHelper<Found["people"][number]>()

const RoleView = () => {
  const projectId = useParam("projectId", "number")!
  const [{ tasks, members }] = useQuery(getRoleView, { projectId })
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const roles = rolesInUse(tasks, members)
  const selected = roles.find((role) => role.id === selectedId)
  const found = selected ? groupByRole(selected.id, tasks, members) : null

  const taskColumns = [
    taskColumn.accessor("name", {
      header: "Task",
      cell: (info) => (
        <NameButton
          name={info.getValue()}
          href={Routes.ShowTaskPage({ projectId, taskId: info.row.original.id })}
        />
      ),
    }),
    taskColumn.accessor("container", { header: "Status" }),
    taskColumn.accessor("complete", { header: "Complete" }),
    taskColumn.accessor("roles", { header: "Roles" }),
  ]
  const personColumns = [
    personColumn.accessor("name", {
      header: "Contributor",
      cell: (info) => (
        <NameButton
          name={info.getValue()}
          href={Routes.ShowContributorPage({ projectId, contributorId: info.row.original.id })}
        />
      ),
    }),
    personColumn.accessor("roles", { header: "Roles" }),
  ]
  if (roles.length === 0) {
    return (
      <p className="text-lg">
        No roles are in use yet. Switch to Assign Roles to add them to tasks or contributors.
      </p>
    )
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2 rounded-lg bg-base-300 p-4">
        {roles.map((role) => (
          <button
            key={role.id}
            type="button"
            aria-pressed={role.id === selectedId}
            className={`btn btn-sm ${role.id === selectedId ? "btn-secondary" : "btn-primary"}`}
            onClick={() => setSelectedId(role.id)}
          >
            {role.name}
          </button>
        ))}
      </div>

      {!found && (
        <p className="mt-4 text-lg">Choose a role to see the tasks and people that have it.</p>
      )}

      {/* keyed by role, so searches and pages start over when another role is chosen */}
      {found && (
        <div key={selectedId}>
          <CollapseCard title={`Tasks (${found.tasks.length})`} className="mt-4" defaultOpen={true}>
            <p className="text-base">
              Tasks given the {selected?.name} role. The people assigned to these tasks are not
              listed under Contributors unless they also have this role themselves.
            </p>
            <Table
              columns={taskColumns}
              data={found.tasks}
              addPagination={true}
              classNames={tableClasses}
            />
          </CollapseCard>
          <CollapseCard
            title={`Contributors (${found.people.length})`}
            className="mt-4"
            defaultOpen={true}
          >
            <p className="text-base">
              People given the {selected?.name} role directly (Assign Contributors or Assign Teams).
              Having it only through a task does not list someone here. Roles on tasks assigned to
              them individually still show on their contribution page.
            </p>
            <Table
              columns={personColumns}
              data={found.people}
              addPagination={true}
              classNames={tableClasses}
            />
          </CollapseCard>
        </div>
      )}
    </div>
  )
}

export default RoleView
