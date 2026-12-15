import "@tanstack/react-table"

declare module "@tanstack/react-table" {
  interface ColumnMeta<TData, TValue> {
    filterVariant?: "text" | "range" | "select" | "multiselect"
    filterPlaceholder?: string
    isHtml?: boolean
    align?: "center" // for numbers, icons and switches; text stays left
    narrowFilter?: boolean // for columns whose values are short
    selectOptions?: { label: string; value: string }[]
  }
}
