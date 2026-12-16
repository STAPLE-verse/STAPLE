import React from "react"
import Link from "next/link"
import { Routes } from "@blitzjs/next"
import { createColumnHelper } from "@tanstack/react-table"
import { MultiSelectCheckbox } from "src/core/components/fields/MultiSelectCheckbox"
import { SelectAllCheckbox } from "src/core/components/fields/SelectAllCheckbox"
import { Tooltip } from "react-tooltip"

export type RoleTeamAssignData = {
  name: string
  members: string
  sharedRoleNames: string
  id: number
  projectId: number
}

const columnHelper = createColumnHelper<RoleTeamAssignData>()

// ColumnDefs
export const roleTeamTableColumns = [
  columnHelper.accessor("name", {
    id: "name",
    header: "Team",
    cell: (info) => (
      <Link
        className="btn btn-outline btn-primary btn-sm h-auto py-1 normal-case"
        href={Routes.ShowTeamPage({
          projectId: info.row.original.projectId,
          teamId: info.row.original.id,
        })}
      >
        {info.getValue()}
      </Link>
    ),
  }),
  columnHelper.accessor("members", {
    id: "members",
    header: "Members",
    cell: (info) => <span>{info.getValue()}</span>,
  }),
  columnHelper.accessor("sharedRoleNames", {
    id: "sharedRoleNames",
    header: "Roles Every Member Has",
    cell: (info) => <span>{info.getValue()}</span>,
  }),
  columnHelper.accessor("id", {
    id: "multiple",
    enableColumnFilter: false,
    enableSorting: false,
    cell: (info) => <MultiSelectCheckbox id={info.getValue()} />,
    header: ({ table }) => (
      <div
        className="flex items-center table-header-tooltip"
        data-tooltip-id="role-team-select-all"
      >
        <SelectAllCheckbox
          allIds={table.getFilteredRowModel().rows.map((row) => row.original.id)}
        />
        <Tooltip
          id="role-team-select-all"
          content="This button selects the rows matching your search, on every page."
          className="z-[1099] ourtooltips"
        />
      </div>
    ),
    meta: { align: "center" },
  }),
]
