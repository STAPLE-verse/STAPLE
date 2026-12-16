import { Routes } from "@blitzjs/next"
import { resolver } from "@blitzjs/rpc"
import db, { CompletedAs, Status } from "db"
import sendNotification from "src/notifications/utils/sendNotification"
import { requireInProject, requireProjectManager } from "src/projectprivileges/utils/requireAccess"
import { BulkUpdateTasksSchema } from "../schemas"

export default resolver.pipe(
  resolver.zod(BulkUpdateTasksSchema),
  resolver.authorize(),
  async (input, ctx) => {
    const { projectId, taskIds, containerId, milestoneId, startDate, deadline } = input
    const assigneeIds = [...(input.projectMembersId ?? []), ...(input.teamsId ?? [])]
    const newTags = input.tags ?? []

    await requireProjectManager(ctx, projectId)
    await requireInProject("task", taskIds, projectId)
    if (containerId) await requireInProject("column", [containerId], projectId)
    if (milestoneId) await requireInProject("milestone", [milestoneId], projectId)
    if (assigneeIds.length) await requireInProject("projectMember", assigneeIds, projectId)

    const tasks = await db.task.findMany({
      where: { id: { in: taskIds } },
      include: { taskLogs: { select: { assignedToId: true } } },
    })
    const assignees = await db.projectMember.findMany({
      where: { id: { in: assigneeIds } },
      include: { users: true },
    })

    // tasks moved into a column go at the bottom of it
    const column = containerId
      ? await db.kanbanBoard.findUnique({ where: { id: containerId } })
      : null
    let nextOrder = containerId ? await db.task.count({ where: { projectId, containerId } }) : 0
    // dragging a task to Done completes it, so this does too
    const completes = column?.name.trim().toLowerCase() === "done"

    const added: { task: (typeof tasks)[number]; assignees: typeof assignees }[] = []

    await db.$transaction(async (prisma) => {
      for (const task of tasks) {
        const moves = containerId && task.containerId !== containerId
        const alreadyAssigned = new Set(task.taskLogs.map((log) => log.assignedToId))
        const newAssignees = assignees.filter((member) => !alreadyAssigned.has(member.id))
        const oldTags = (Array.isArray(task.tags) ? task.tags : []) as {
          key: string
          value: string
        }[]
        const tagsToAdd = newTags.filter((tag) => !oldTags.some((old) => old.value === tag))

        await prisma.task.update({
          where: { id: task.id },
          data: {
            containerId: moves ? containerId : undefined,
            containerTaskOrder: moves ? nextOrder++ : undefined,
            status: completes ? Status.COMPLETED : undefined,
            milestoneId: milestoneId ?? undefined,
            startDate: startDate ?? undefined,
            deadline: deadline ?? undefined,
            tags: tagsToAdd.length
              ? [...oldTags, ...tagsToAdd.map((tag) => ({ key: tag, value: tag }))]
              : undefined,
            assignedMembers: newAssignees.length
              ? { connect: newAssignees.map(({ id }) => ({ id })) }
              : undefined,
          },
        })

        for (const member of newAssignees) {
          await prisma.taskLog.create({
            data: {
              taskId: task.id,
              assignedToId: member.id,
              completedAs: member.name === null ? CompletedAs.INDIVIDUAL : CompletedAs.TEAM,
            },
          })
        }

        if (newAssignees.length) added.push({ task, assignees: newAssignees })
      }
    })

    if (added.length) {
      const me = await db.user.findUnique({ where: { id: ctx.session.userId! } })
      const createdBy =
        me?.firstName && me?.lastName ? `${me.firstName} ${me.lastName}` : me?.username

      for (const { task, assignees: members } of added) {
        await sendNotification(
          {
            templateId: "taskAssigned",
            recipients: Array.from(new Set(members.flatMap((m) => m.users.map((u) => u.id)))),
            data: {
              taskName: task.name,
              createdBy,
              deadline: deadline ?? task.deadline ?? undefined,
            },
            projectId,
            routeData: {
              path: Routes.ShowTaskPage({ projectId, taskId: task.id }).href,
            },
          },
          ctx
        )
      }
    }

    return { count: tasks.length }
  }
)
