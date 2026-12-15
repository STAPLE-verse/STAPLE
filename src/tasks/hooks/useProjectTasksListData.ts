import { myReadStatus } from "src/comments/utils/myReadStatus"
import { useEffect, useMemo, useState } from "react"
import { usePaginatedQuery, useQuery } from "@blitzjs/rpc"
import { useCurrentUser } from "src/users/hooks/useCurrentUser"
import getTasks, { GetTasksInput } from "../queries/getTasks"
import { MemberPrivileges } from "@prisma/client"
import { useMemberPrivileges } from "src/projectprivileges/components/MemberPrivilegesContext"
import { processProjectTasks } from "../tables/processing/processProjectTasks"
import getUserProjectMemberIds from "src/tasks/queries/getUserProjectMemberIds"

export default function useProjectTasksListData(
  projectId: number | undefined,
  viewWhere: object[] = []
) {
  const currentUser = useCurrentUser()
  const { privilege } = useMemberPrivileges()
  const [queryParams, setQueryParams] = useState<GetTasksInput | null>(null)
  const [userMemberIds = []] = useQuery(getUserProjectMemberIds, {
    projectId: projectId!,
    userId: currentUser?.id!,
  })

  useEffect(() => {
    if (!privilege || !currentUser || !projectId) return

    let baseParams: GetTasksInput = {
      where: {
        project: { id: projectId },
      },
      orderBy: [{ id: "asc" }],
      include: {
        container: {
          select: { name: true },
        },
        formVersion: true,
        taskLogs: {
          include: {
            assignedTo: { select: { name: true, users: { select: { id: true } } } },
            comments: {
              include: {
                commentReadStatus: myReadStatus(currentUser.id),
                author: {
                  include: {
                    users: {
                      select: {
                        id: true,
                        username: true,
                        firstName: true,
                        lastName: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }

    if (privilege === MemberPrivileges.CONTRIBUTOR) {
      baseParams.where = {
        ...baseParams.where,
        OR: [
          {
            assignedMembers: {
              some: {
                users: {
                  some: {
                    id: currentUser.id,
                  },
                },
              },
            },
          },
        ],
      }

      baseParams.include = {
        ...baseParams.include,
        taskLogs: {
          where: {
            assignedToId: {
              in: userMemberIds,
            },
          },
          include: {
            assignedTo: { select: { name: true, users: { select: { id: true } } } },
            comments: {
              include: {
                commentReadStatus: myReadStatus(currentUser.id),
                author: {
                  include: {
                    users: {
                      select: {
                        id: true,
                        username: true,
                        firstName: true,
                        lastName: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }
    }

    setQueryParams(baseParams)
  }, [privilege, currentUser, projectId, userMemberIds])

  const queryInput = useMemo(() => {
    const base = queryParams ?? {
      where: { project: { id: -1 } }, // dummy query until params are ready
      orderBy: [{ id: "asc" }],
    }

    // No skip or take: the table filters, sorts and pages the whole list itself
    return { ...base, where: { ...base.where, AND: viewWhere } }
  }, [queryParams, viewWhere])

  const [{ tasks: fetchedTasks = [] }, { refetch }] = usePaginatedQuery(getTasks, queryInput)

  const tasks = processProjectTasks(fetchedTasks, async () => {
    await refetch()
  })
  return { tasks, fetchedTasks, refetchTasks: refetch }
}
