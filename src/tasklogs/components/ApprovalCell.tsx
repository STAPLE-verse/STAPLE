import { MemberPrivileges } from "@prisma/client"
import { CheckCircleIcon, ClockIcon, XCircleIcon } from "@heroicons/react/24/outline"
import { eventBus } from "src/core/utils/eventBus"
import { ApproveDropdown } from "./ApproveTask"

// Project managers set approval here; everyone else just sees it
export const ApprovalCell = ({
  value,
  taskLogId,
  privilege,
  refetchTaskData,
}: {
  value: boolean | null
  taskLogId: number | undefined
  privilege: MemberPrivileges
  refetchTaskData?: () => void
}) => {
  if (privilege === MemberPrivileges.PROJECT_MANAGER && taskLogId !== undefined) {
    return (
      // keyed, so the menu never keeps another row's choice after sorting or filtering
      <div key={taskLogId} className="mx-auto w-36">
        <ApproveDropdown
          value={value}
          taskLogId={taskLogId}
          onChange={() => {}}
          onSaved={() => {
            refetchTaskData?.()
            eventBus.emit("taskLogUpdated")
          }}
        />
      </div>
    )
  }

  return (
    <div className="flex justify-center">
      {value === true ? (
        <CheckCircleIcon className="h-6 w-6 text-success" title="Approved" />
      ) : value === false ? (
        <XCircleIcon className="h-6 w-6 text-error" title="Not approved" />
      ) : (
        <ClockIcon className="h-6 w-6 text-warning" title="Pending" />
      )}
    </div>
  )
}
