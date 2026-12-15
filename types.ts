import { SimpleRolesIsAuthorized } from "@blitzjs/auth"
import { User } from "db"

export type Role = "ADMIN" | "USER"

declare module "@blitzjs/auth" {
  export interface Session {
    isAuthorized: SimpleRolesIsAuthorized<Role>
    PublicData: {
      userId: User["id"]
      role: Role
      tooltips: boolean
      /** Saved theme; absent on sessions created before themes were saved. */
      theme?: string
    }
  }
}

// Extend the ColumnDef type globally in @tanstack/react-table
declare module "@tanstack/react-table" {
  interface ColumnMeta<TData, TValue> {
    filterVariant?: "text" | "range" | "select" | "multiselect"
    isHtml?: boolean
    align?: "center" // for numbers, icons and switches; text stays left
    narrowFilter?: boolean // for columns whose values are short
    selectOptions?: { label: string; value: string }[]
  }
}
