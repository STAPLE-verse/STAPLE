import { createContext, useContext, useState } from "react"
import { invalidateQuery, useMutation } from "@blitzjs/rpc"
import { CompletedAs, Status } from "db"
import toast from "react-hot-toast"
import Modal from "src/core/components/Modal"
import getTaskTags from "src/tags/queries/getTaskTags"
import CompleteSchema from "src/tasklogs/components/CompleteSchema"
import updateTaskLog from "src/tasklogs/mutations/updateTaskLog"
import getTasks from "../queries/getTasks"
import getMyDoneTaskIds from "../queries/getMyDoneTaskIds"

export type MyAssignment = {
  // the latest log of this assignment
  log: { id: number; status: string; metadata: unknown }
  // set for a team assignment
  teamName: string | null
}

export type MyTaskPart = {
  taskName: string
  completedById: number | undefined
  form?: { schema: unknown; uiSchema: unknown }
  assignments: MyAssignment[]
}

type MyParts = {
  parts: Record<number, MyTaskPart>
  // whether a task leaves the list once it is done
  hideDone: boolean
}

// The form and count buttons share a width, so they line up down the column
const BUTTON_WIDTH = "w-36"

export const MyPartContext = createContext<MyParts>({ parts: {}, hideDone: false })

const refreshLists = async () => {
  await invalidateQuery(getMyDoneTaskIds)
  await invalidateQuery(getTasks)
  await invalidateQuery(getTaskTags)
}

const AssignmentControl = ({
  part,
  assignment,
}: {
  part: MyTaskPart
  assignment: MyAssignment
}) => {
  const { hideDone } = useContext(MyPartContext)
  const [updateTaskLogMutation, { isLoading }] = useMutation(updateTaskLog)
  const { log, teamName } = assignment
  const completed = log.status === Status.COMPLETED
  const completedAs = teamName ? CompletedAs.TEAM : CompletedAs.INDIVIDUAL

  if (part.completedById === undefined) return null

  // A task with a form is completed by filling the form in
  if (part.form) {
    return (
      <div className={BUTTON_WIDTH}>
        <CompleteSchema
          taskLog={log}
          completedById={part.completedById}
          completedAs={completedAs}
          schema={part.form.schema}
          ui={part.form.uiSchema}
          label={completed ? "Edit Response" : "Fill form"}
          refetchTaskData={refreshLists}
        />
      </div>
    )
  }

  const save = async (status: Status) => {
    try {
      await updateTaskLogMutation({
        id: log.id,
        status,
        completedById: part.completedById!,
        completedAs,
      })
      await refreshLists()
      return true
    } catch (error) {
      console.error("Error updating task log:", error)
      toast.error("Failed to update the task")
      return false
    }
  }

  const handleChange = async (done: boolean) => {
    const saved = await save(done ? Status.COMPLETED : Status.NOT_COMPLETED)
    if (!saved || !done || !hideDone) return

    // The row is about to disappear, so offer a way back
    toast.success(
      (message) => (
        <span className="flex items-center gap-2">
          Completed {part.taskName}
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={async () => {
              toast.dismiss(message.id)
              await save(Status.NOT_COMPLETED)
            }}
          >
            Undo
          </button>
        </span>
      ),
      { duration: 8000 }
    )
  }

  return (
    <input
      type="checkbox"
      className="toggle toggle-success"
      aria-label={`My part of ${part.taskName}${teamName ? ` for ${teamName}` : ""}`}
      title={teamName ? `Completes this for everyone on ${teamName}` : "Mark your part completed"}
      checked={completed}
      disabled={isLoading}
      onChange={(event) => handleChange(event.target.checked)}
    />
  )
}

export const MyPartCell = ({ taskId }: { taskId: number }) => {
  const { parts } = useContext(MyPartContext)
  const [open, setOpen] = useState(false)
  const part = parts[taskId]
  if (!part) return null

  const [first] = part.assignments
  if (part.assignments.length === 1 && first) {
    return (
      <div key={first.log.id}>
        <AssignmentControl part={part} assignment={first} />
      </div>
    )
  }

  const done = part.assignments.filter((a) => a.log.status === Status.COMPLETED).length

  return (
    <>
      <button
        type="button"
        className={`btn btn-info ${BUTTON_WIDTH}`}
        onClick={() => setOpen(true)}
      >
        {done} of {part.assignments.length}
      </button>
      <Modal open={open} size="w-11/12 max-w-xl">
        <h3 className="text-xl mb-4">{part.taskName}</h3>
        {part.assignments.map((assignment) => (
          <div key={assignment.log.id} className="flex items-center justify-between gap-4 mb-3">
            <span>{assignment.teamName ?? "You"}</span>
            <div>
              <AssignmentControl part={part} assignment={assignment} />
            </div>
          </div>
        ))}
        <div className="modal-action">
          <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
            Close
          </button>
        </div>
      </Modal>
    </>
  )
}
