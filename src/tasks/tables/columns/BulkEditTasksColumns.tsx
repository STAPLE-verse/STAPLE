import { Routes } from "@blitzjs/next"
import { createColumnHelper } from "@tanstack/react-table"
import { useMemo } from "react"
import DateFormat from "src/core/components/DateFormat"
import { MultiSelectCheckbox } from "src/core/components/fields/MultiSelectCheckbox"
import { SelectAllCheckbox } from "src/core/components/fields/SelectAllCheckbox"
import { NameButton } from "src/roles/components/NameButton"

export type BulkEditTaskData = {
  id: number
  projectId: number
  name: string
  column: string
  milestone: string
  startDate: Date | null
  deadline: Date | null
  assigned: string
  tags: string
}

const columnHelper = createColumnHelper<BulkEditTaskData>()

const dateCell = (date: Date | null) => (date ? <DateFormat date={date} preset="date" /> : null)

export const useBulkEditTasksColumns = () => {
  return useMemo(
    () => [
      columnHelper.accessor("id", {
        id: "multiple",
        enableColumnFilter: false,
        enableSorting: false,
        cell: (info) => <MultiSelectCheckbox id={info.getValue()} />,
        header: ({ table }) => (
          <div className="flex items-center" title="Select the rows matching your search">
            <SelectAllCheckbox
              allIds={table.getFilteredRowModel().rows.map((row) => row.original.id)}
            />
          </div>
        ),
        meta: { align: "center" },
      }),
      columnHelper.accessor("name", {
        cell: (info) => (
          <NameButton
            name={info.getValue()}
            href={Routes.ShowTaskPage({
              projectId: info.row.original.projectId,
              taskId: info.row.original.id,
            })}
          />
        ),
        header: "Name",
      }),
      columnHelper.accessor("column", { header: "Status" }),
      columnHelper.accessor("milestone", { header: "Milestone" }),
      columnHelper.accessor("startDate", {
        header: "Start",
        enableColumnFilter: false,
        cell: (info) => dateCell(info.getValue()),
      }),
      columnHelper.accessor("deadline", {
        header: "Due",
        enableColumnFilter: false,
        cell: (info) => dateCell(info.getValue()),
      }),
      columnHelper.accessor("assigned", { header: "Assigned" }),
      columnHelper.accessor("tags", { header: "Tags" }),
    ],
    []
  )
}
