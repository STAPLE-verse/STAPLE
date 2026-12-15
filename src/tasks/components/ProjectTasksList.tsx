import { useParam } from "@blitzjs/next"
import { ProjectTasksColumns } from "src/tasks/tables/columns/ProjectTasksColumns"
import Table from "src/core/components/Table"
import useProjecTasksListData from "../hooks/useProjectTasksListData"
import { useEffect, useState } from "react"
import { ColumnFiltersState, PaginationState } from "@tanstack/react-table"

export const ProjectTasksList = ({ hiddenTaskIds }: { hiddenTaskIds: number[] }) => {
  const projectId = useParam("projectId", "number")
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [search, setSearch] = useState("")
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])

  // Back to the first page when done tasks are shown or hidden
  useEffect(() => {
    setPagination((prev) => ({ ...prev, pageIndex: 0 }))
  }, [hiddenTaskIds.length])

  const { tasks, count } = useProjecTasksListData(
    projectId,
    pagination,
    search,
    columnFilters,
    hiddenTaskIds
  )
  const pageCount = Math.max(1, Math.ceil((count ?? 0) / pagination.pageSize))

  const handlePaginationChange = (
    updater: PaginationState | ((state: PaginationState) => PaginationState)
  ) => {
    setPagination((prev) => (typeof updater === "function" ? updater(prev) : updater))
  }

  const handleGlobalFilterChange = (filter: string) => {
    setSearch(filter)
    setPagination((prev) => ({ ...prev, pageIndex: 0 }))
  }

  const handleColumnFiltersChange = (filters: ColumnFiltersState) => {
    setColumnFilters(filters)
    setPagination((prev) => ({ ...prev, pageIndex: 0 }))
  }

  return (
    <div className="rounded-b-box rounded-tr-box bg-base-300 p-4">
      <div className="overflow-x-auto">
        <Table
          columns={ProjectTasksColumns}
          data={tasks}
          addPagination={true}
          manualPagination={true}
          paginationState={pagination}
          onPaginationChange={handlePaginationChange}
          pageCount={pageCount}
          pageSizeOptions={[10, 25, 50, 100]}
          onGlobalFilterChange={handleGlobalFilterChange}
          onColumnFiltersChange={handleColumnFiltersChange}
        />
      </div>
    </div>
  )
}
