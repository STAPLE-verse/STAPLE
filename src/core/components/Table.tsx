import {
  ColumnDef,
  ColumnFiltersState,
  FilterFn,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  useReactTable,
  getPaginationRowModel,
  getFacetedMinMaxValues,
  PaginationState,
  OnChangeFn,
} from "@tanstack/react-table"
import React from "react"

import { ChevronUpIcon, ChevronDownIcon, ChevronUpDownIcon } from "@heroicons/react/24/outline"

import Filter from "src/core/components/Filter"
import { buildSearchableString } from "src/core/utils/tableFilters"
import TooltipWrapper from "./TooltipWrapper"

const specialSearchTokens = new Set([
  "read",
  "unread",
  "completed",
  "complete",
  "not completed",
  "approved",
  "not approved",
  "pending",
])

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
const containsWholeWord = (text: string, word: string) => {
  const escapedWord = escapeRegExp(word)
  const regex = new RegExp(`\\b${escapedWord}\\b`)
  return regex.test(text)
}

const matchesSpecialTokenInText = (text: string, token: string) => {
  if (!text) {
    return false
  }

  const normalized = text.toLowerCase()

  if (token === "completed") {
    return /(?<!not\s)\bcompleted\b/.test(normalized)
  }

  if (token === "complete") {
    return /(?<!not\s)(?<!in)\bcomplete\b/.test(normalized)
  }

  if (token === "not completed") {
    return /\bnot\s+completed\b/.test(normalized)
  }

  return containsWholeWord(normalized, token)
}

const matchesBooleanToken = (token: string, value: boolean | null, keyPath: string): boolean => {
  const normalizedKey = keyPath.toLowerCase()
  const isReadKey = normalizedKey.includes("read")
  const isCompletionKey = normalizedKey.includes("status") || normalizedKey.includes("complete")
  const isApprovalKey = normalizedKey.includes("approve")

  if (token === "read") {
    return isReadKey && value === true
  }

  if (token === "unread") {
    return isReadKey && value === false
  }

  if (token === "completed" || token === "complete") {
    return isCompletionKey && value === true
  }

  if (token === "not completed") {
    return isCompletionKey && value === false
  }

  if (token === "approved") {
    return isApprovalKey && value === true
  }

  if (token === "not approved") {
    return isApprovalKey && value === false
  }

  if (token === "pending") {
    return isApprovalKey && (value === null || value === undefined)
  }

  return false
}

const matchesSpecialToken = (data: unknown, token: string, keyPath = ""): boolean => {
  if (data === null || data === undefined) {
    return matchesBooleanToken(token, data as null, keyPath)
  }

  if (typeof data === "boolean") {
    return matchesBooleanToken(token, data, keyPath)
  }

  if (Array.isArray(data)) {
    return data.some((item) => matchesSpecialToken(item, token, keyPath))
  }

  if (data instanceof Date) {
    return false
  }

  if (typeof data === "object") {
    return Object.entries(data as Record<string, unknown>).some(([key, value]) => {
      const nextPath = keyPath ? `${keyPath}.${key}` : key
      return matchesSpecialToken(value, token, nextPath)
    })
  }

  return false
}

type TableProps<TData> = {
  columns: ColumnDef<TData, any>[]
  data: TData[]
  filters?: {} //pass object with the type of filter for a given colunm based on colunm id
  enableSorting?: boolean
  enableFilters?: boolean
  enableGlobalSearch?: boolean
  globalSearchPlaceholder?: string
  toolbar?: React.ReactNode // switches shown on the same row as the search box
  addPagination?: boolean
  manualPagination?: boolean
  paginationState?: PaginationState
  onPaginationChange?: OnChangeFn<PaginationState>
  pageCount?: number
  pageSizeOptions?: number[]
  initialPageSize?: number // only when the table does its own paging
  onGlobalFilterChange?: (filter: string) => void
  onColumnFiltersChange?: (filters: ColumnFiltersState) => void
  classNames?: {
    table?: string
    thead?: string
    tbody?: string
    tfoot?: string
    th?: string
    td?: string
    paginationButton?: string
    pageInfo?: string
    goToPageInput?: string
    pageSizeSelect?: string
    searchContainer?: string
    searchInput?: string
  }
}

const defaultGlobalFilterFn: FilterFn<any> = (row, _columnId, filterValue) => {
  const searchValue = String(filterValue ?? "")
    .toLowerCase()
    .trim()

  if (!searchValue) {
    return true
  }

  try {
    const rowValue = buildSearchableString(row.original ?? {})
    if (specialSearchTokens.has(searchValue)) {
      if (matchesSpecialToken(row.original, searchValue)) {
        return true
      }
      return matchesSpecialTokenInText(rowValue, searchValue)
    }
    return rowValue.includes(searchValue)
  } catch (error) {
    return false
  }
}

const Table = <TData,>({
  columns,
  data,
  classNames,
  enableSorting = true,
  enableFilters = true,
  enableGlobalSearch = true,
  globalSearchPlaceholder = "Search...",
  toolbar,
  addPagination = false,
  manualPagination = false,
  paginationState,
  onPaginationChange,
  pageCount: controlledPageCount,
  pageSizeOptions = [5, 10, 20, 30, 40, 50],
  initialPageSize = 5,
  onGlobalFilterChange,
  onColumnFiltersChange,
}: TableProps<TData>) => {
  const [sorting, setSorting] = React.useState([])
  const [globalFilter, setGlobalFilter] = React.useState("")
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [internalPagination, setInternalPagination] = React.useState<PaginationState>({
    pageIndex: 0,
    pageSize: initialPageSize,
  })

  const resolvedPaginationState = manualPagination
    ? paginationState ?? { pageIndex: 0, pageSize: 5 }
    : internalPagination

  const handlePaginationChange: OnChangeFn<PaginationState> = manualPagination
    ? onPaginationChange ?? (() => {})
    : setInternalPagination

  const table = useReactTable({
    data,
    columns,
    enableSorting: enableSorting,
    enableFilters: enableFilters,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    ...(manualPagination ? {} : { getPaginationRowModel: getPaginationRowModel() }),
    getFacetedMinMaxValues: getFacetedMinMaxValues(),
    manualPagination,
    pageCount: manualPagination ? controlledPageCount : undefined,
    state: {
      sorting: sorting,
      columnFilters: columnFilters,
      globalFilter: globalFilter,
      pagination: resolvedPaginationState,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: handlePaginationChange,
    globalFilterFn: defaultGlobalFilterFn,
    autoResetPageIndex: false,
  })

  const currentPage = table.getState().pagination.pageIndex + 1
  const pageCount = table.getPageCount()
  const pageIndex = table.getState().pagination.pageIndex

  const globalSearchTooltipId = React.useId()

  React.useEffect(() => {
    if (!addPagination) return
    if (!manualPagination && pageCount > 0 && pageIndex >= pageCount) {
      table.setPageIndex(0)
    }
  }, [addPagination, pageCount, pageIndex, table, manualPagination])

  const isFirstFilterRender = React.useRef(true)
  React.useEffect(() => {
    if (isFirstFilterRender.current) {
      isFirstFilterRender.current = false
      return
    }
    if (!addPagination) return
    if (manualPagination) {
      onGlobalFilterChange?.(globalFilter)
    } else {
      table.setPageIndex(0)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [globalFilter])

  const isFirstColumnFilterRender = React.useRef(true)
  React.useEffect(() => {
    if (isFirstColumnFilterRender.current) {
      isFirstColumnFilterRender.current = false
      return
    }
    if (!addPagination) return
    if (manualPagination) {
      onColumnFiltersChange?.(columnFilters)
    } else {
      table.setPageIndex(0)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columnFilters])

  return (
    <>
      {enableGlobalSearch && (
        <div
          className={`mb-2 mt-2 mr-2 flex flex-wrap items-center justify-end gap-4 ${
            classNames?.searchContainer || ""
          }`}
        >
          {toolbar}
          <input
            type="text"
            value={globalFilter ?? ""}
            onChange={(event) => setGlobalFilter(event.target.value)}
            placeholder={globalSearchPlaceholder}
            aria-label="Search table data"
            data-tooltip-id={globalSearchTooltipId}
            data-tooltip-content="Searches all data in table (including comments, log dates, and more)."
            className={`input input-primary input-bordered border-2 bg-base-300 rounded input-sm w-full max-w-xs focus:outline-secondary ${
              classNames?.searchInput || ""
            }`}
          />
          <TooltipWrapper
            id={globalSearchTooltipId}
            content="Global search scans all table data, including hidden columns and filters."
            className="z-[1099] ourtooltips"
          />
        </div>
      )}
      <table className={classNames?.table || "table"}>
        <thead className={classNames?.thead || "text-xl text-base-content"}>
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th key={header.id} className={`align-top ${classNames?.th || ""}`}>
                  {header.isPlaceholder ? null : (
                    <>
                      <div
                        className={`flex flex-row gap-2 ${
                          header.column.columnDef.meta?.align === "center" ? "justify-center" : ""
                        } ${header.column.getCanSort() ? "cursor-pointer select-none" : ""}`}
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {{
                          asc: <ChevronUpIcon className="w-5 h-5" />,
                          desc: <ChevronDownIcon className="w-5 h-5" />,
                        }[header.column.getIsSorted() as string] ?? null}
                        {header.column.getCanSort() && !header.column.getIsSorted() ? (
                          <ChevronUpDownIcon className="w-5 h-5" />
                        ) : null}
                      </div>
                      {header.column.getCanFilter() ? (
                        <div
                          className={`mt-1 flex ${
                            header.column.columnDef.meta?.align === "center" ? "justify-center" : ""
                          }`}
                        >
                          <Filter column={header.column} />
                        </div>
                      ) : null}
                    </>
                  )}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody className={classNames?.tbody || "text-lg"}>
          {table.getRowModel().rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="text-center p-3">
                No data found
              </td>
            </tr>
          ) : (
            table.getRowModel().rows.map((row) => (
              <tr key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={`${classNames?.td || ""} ${
                      // also centres what a cell wraps itself in, whether a flex row or a block
                      cell.column.columnDef.meta?.align === "center"
                        ? "text-center [&>*]:mx-auto [&>*]:justify-center"
                        : ""
                    }`}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
        <tfoot className={classNames?.tfoot}>
          {table.getFooterGroups().map((footerGroup) => (
            <tr key={footerGroup.id}>
              {footerGroup.headers.map((header) => (
                <th key={header.id}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.footer, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </tfoot>
      </table>
      {addPagination && table.getRowModel().rows.length > 0 && pageCount > 1 && (
        <>
          {/* Pagination buttons */}
          <div className="flex items-center gap-2">
            <button
              className={`btn btn-secondary ${classNames?.paginationButton || ""}`}
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
              type="button"
            >
              {"<<"}
            </button>
            <button
              className={`btn btn-secondary ${classNames?.paginationButton || ""}`}
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              type="button"
            >
              {"<"}
            </button>
            <button
              className={`btn btn-secondary ${classNames?.paginationButton || ""}`}
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              type="button"
            >
              {">"}
            </button>
            <button
              className={`btn btn-secondary ${classNames?.paginationButton || ""}`}
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
              type="button"
            >
              {">>"}
            </button>
            {/* Curent page info */}
            <span className={`flex items-center gap-1 ${classNames?.pageInfo || ""}`}>
              <div>Page</div>
              <strong>
                {currentPage} of {pageCount}
              </strong>
            </span>
            {/* Go to page input */}
            <span className={`flex items-center gap-1 ${classNames?.goToPageInput || ""}`}>
              | Go to:
              <input
                type="number"
                defaultValue={table.getState().pagination.pageIndex + 1}
                onChange={(e) => {
                  const page = e.target.value ? Number(e.target.value) - 1 : 0
                  table.setPageIndex(page)
                }}
                className="text-secondary input-secondary input-bordered border-2 bg-base-300 rounded input-sm w-20 mt-0"
                min={1}
                max={table.getPageCount()}
              />
            </span>
            {/* Select page size input */}
            <select
              value={table.getState().pagination.pageSize}
              onChange={(e) => {
                table.setPageSize(Number(e.target.value))
              }}
              className={`text-secondary input-secondary input-bordered border-2 bg-base-300 rounded input-sm leading-normal mt-0 ${
                classNames?.pageSizeSelect || ""
              }`}
            >
              {pageSizeOptions.map((pageSize) => (
                <option key={pageSize} value={pageSize}>
                  Show {pageSize}
                </option>
              ))}
            </select>
          </div>
        </>
      )}
    </>
  )
}

export default Table
