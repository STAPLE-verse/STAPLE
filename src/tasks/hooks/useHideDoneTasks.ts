import { useState } from "react"
import { useQuery } from "@blitzjs/rpc"
import { useCurrentUser } from "src/users/hooks/useCurrentUser"
import getMyDoneTaskIds from "../queries/getMyDoneTaskIds"

// Starts from the profile setting. Changing it here lasts only while the list is open.
export function useHideDoneTasks() {
  const currentUser = useCurrentUser()
  const [hideDone, setHideDone] = useState(currentUser?.hideDoneTasks ?? false)
  const [doneTaskIds] = useQuery(getMyDoneTaskIds, null)

  // Goes into the list query, so that pages stay full
  const hiddenWhere = hideDone ? { id: { notIn: doneTaskIds } } : {}

  return { hideDone, setHideDone, hiddenWhere }
}
