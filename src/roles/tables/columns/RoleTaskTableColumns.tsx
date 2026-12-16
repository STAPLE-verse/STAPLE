import React, { useMemo } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import remarkBreaks from "remark-breaks"
import { createColumnHelper } from "@tanstack/react-table"
import Link from "next/link"
import { Routes } from "@blitzjs/next"
import { MultiSelectCheckbox } from "../../../core/components/fields/MultiSelectCheckbox"
import { SelectAllCheckbox } from "../../../core/components/fields/SelectAllCheckbox"
import { Tooltip } from "react-tooltip"

export type RoleTaskTableData = {
  name: string
  description: string
  rolesNames: string
  id: number
  projectId: number
}

const columnHelper = createColumnHelper<RoleTaskTableData>()

// ColumnDefs
export const useRoleTaskTableColumns = () => {
  return useMemo(
    () => [
      columnHelper.accessor("name", {
        id: "name",
        cell: (info) => (
          <Link
            className="btn btn-outline btn-primary btn-sm h-auto py-1 normal-case"
            href={Routes.ShowTaskPage({
              projectId: info.row.original.projectId,
              taskId: info.row.original.id,
            })}
          >
            {info.getValue()}
          </Link>
        ),
        header: "Name",
      }),
      columnHelper.accessor("description", {
        id: "description",
        cell: (info) => {
          const value = info.getValue() || ""
          const truncated = value.length > 200 ? `${value.slice(0, 200)}...` : value
          return (
            <div className="markdown-display">
              <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>{truncated}</ReactMarkdown>
            </div>
          )
        },
        header: "Instructions",
      }),
      columnHelper.accessor("rolesNames", {
        id: "rolesNames",
        header: "Roles",
        cell: (info) => <span>{info.getValue()}</span>,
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
            data-tooltip-id="role-task-select-all"
          >
            <SelectAllCheckbox
              allIds={table.getFilteredRowModel().rows.map((row) => row.original.id)}
            />
            <Tooltip
              id="role-task-select-all"
              content="This button selects the rows matching your search, on every page."
              className="ml-2 z-[1099] ourtooltips"
            />
          </div>
        ),
        meta: { align: "center" },
      }),
    ],
    []
  )
}
