import React, { useMemo } from "react"
import { createColumnHelper } from "@tanstack/react-table"
import Link from "next/link"
import { Routes } from "@blitzjs/next"
import { MultiSelectCheckbox } from "src/core/components/fields/MultiSelectCheckbox"
import { SelectAllCheckbox } from "src/core/components/fields/SelectAllCheckbox"
import { Tooltip } from "react-tooltip"

export type ContributorRoleData = {
  username: string
  firstname: string
  lastname: string
  roleNames: string
  id: number
  projectId: number
}

const columnHelper = createColumnHelper<ContributorRoleData>()

// ColumnDefs
export const useRoleContributorTableColumns = () => {
  return useMemo(
    () => [
      columnHelper.accessor("username", {
        id: "username",
        cell: (info) => (
          <Link
            className="btn btn-outline btn-primary btn-sm h-auto py-1 normal-case"
            href={Routes.ShowContributorPage({
              projectId: info.row.original.projectId,
              contributorId: info.row.original.id,
            })}
          >
            {info.getValue()}
          </Link>
        ),
        header: "Username",
      }),

      columnHelper.accessor("firstname", {
        id: "firstname",
        cell: (info) => <span>{info.getValue()}</span>,
        header: "First Name",
      }),
      columnHelper.accessor("lastname", {
        id: "lastname",
        cell: (info) => <span>{info.getValue()}</span>,
        header: "Last Name",
      }),
      columnHelper.accessor("roleNames", {
        id: "roleNames",
        header: "Roles",
        cell: (info) => <div>{info.getValue()}</div>,
        enableColumnFilter: true,
      }),
      columnHelper.accessor("id", {
        id: "multiple",
        enableColumnFilter: false,
        enableSorting: false,
        cell: (info) => <MultiSelectCheckbox id={info.getValue()} />,
        header: ({ table }) => (
          <div
            className="flex items-center table-header-tooltip"
            data-tooltip-id="role-contributor-select-all"
          >
            <SelectAllCheckbox
              allIds={table.getFilteredRowModel().rows.map((row) => row.original.id)}
            />
            <Tooltip
              id="role-contributor-select-all"
              content="This button selects the rows matching your search, on every page."
              className="z-[1099] ourtooltips"
            />
          </div>
        ),
        meta: { align: "center" },
      }),
    ],
    []
  )
}
