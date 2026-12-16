import { useEffect } from "react"
import { BreadcrumbEntityType } from "../types"
import getBreadcrumbLabel from "../queries/getBreadcrumbLabel"
import { invoke } from "@blitzjs/rpc"
import { useBreadcrumbCache } from "../components/BreadcrumbCacheContext"

export const segmentToTypeMap: Record<string, BreadcrumbEntityType> = {
  projects: "project",
  tasks: "task",
  milestones: "milestone",
  teams: "team",
  contributors: "contributor",
  forms: "form",
}

export function useBreadcrumbNames(pathSegments: string[]) {
  // We are using composity keys of the type and the id: "project:1", "task:99"
  const { names, setName } = useBreadcrumbCache()
  // a new array every render, so the effect below watches the path itself
  const path = pathSegments.join("/")

  // Look the names up again on every page change, since they may have been renamed (the cached
  // name stays on screen in the meantime)
  useEffect(() => {
    const fetchLabel = async (type: BreadcrumbEntityType, id: string) => {
      const key = `${type}:${id}`
      try {
        const label = await invoke(getBreadcrumbLabel, {
          type,
          id: parseInt(id, 10),
        })
        if (label) setName(key, label)
      } catch (e) {
        console.warn("Could not fetch breadcrumb name for", key)
      }
    }

    const segments = path.split("/")
    segments.forEach((segment, index) => {
      const prev = segments[index - 1]
      if (!prev) return
      const type = segmentToTypeMap[prev]
      if (type && /^\d+$/.test(segment)) void fetchLabel(type, segment)
    })
  }, [path, setName])

  return names
}
