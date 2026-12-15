import type { MyTaskPart } from "../components/MyPart"

type MyTask = {
  id: number
  projectId: number
  name: string
  formVersion?: { schema: unknown; uiSchema: unknown } | null
}

type MyLog = {
  id: number
  taskId: number
  status: string
  metadata: unknown
  assignedTo?: { name: string | null } | null
}

// What the My Part column needs, by task. Pass only the latest log of each of this person's own
// assignments, and their own member row in each project.
export function buildMyParts(
  myLatestLogs: { log: MyLog; task: MyTask }[],
  myMembers: { id: number; projectId: number }[]
) {
  const parts: Record<number, MyTaskPart> = {}

  myLatestLogs.forEach(({ log, task }) => {
    const part = (parts[log.taskId] ??= {
      taskName: task.name,
      completedById: myMembers.find((member) => member.projectId === task.projectId)?.id,
      form: task.formVersion ?? undefined,
      assignments: [],
    })
    part.assignments.push({ log, teamName: log.assignedTo?.name ?? null })
  })

  return parts
}
