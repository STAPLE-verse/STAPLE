import { resolver } from "@blitzjs/rpc"
import db, { Prisma } from "db"
import { CopyProjectSchema } from "../schemas"

import { requireProjectManager } from "src/projectprivileges/utils/requireAccess"
export default resolver.pipe(
  resolver.zod(CopyProjectSchema),
  resolver.authorize(),
  async ({ id }, ctx) => {
    await requireProjectManager(ctx, id)
    const userId = ctx.session.userId

    const original = await db.project.findFirstOrThrow({
      where: { id },
      include: {
        containers: true,
        milestones: {
          include: { children: { select: { id: true } } },
        },
        roles: true,
        elements: {
          include: { children: { select: { id: true } } },
        },
        tasks: {
          include: { roles: { select: { id: true } } },
        },
      },
    })

    return db.$transaction(
      async (tx) => {
        // Forms owned by someone else are duplicated into the copier's account, so the copy
        // doesn't depend on a form the copier can't see or edit. Own forms are shared as before.
        const usedVersionIds = Array.from(
          new Set(
            [original.formVersionId, ...original.tasks.map((t) => t.formVersionId)].filter(
              (v): v is number => v !== null && v !== undefined
            )
          )
        )
        const usedVersions = await tx.formVersion.findMany({
          where: { id: { in: usedVersionIds } },
          include: { form: true },
        })
        const formVersionIdMap = new Map<number, number>()
        const foreignByForm = new Map<number, typeof usedVersions>()
        for (const v of usedVersions) {
          if (v.form.userId === userId) continue
          foreignByForm.set(v.formId, [...(foreignByForm.get(v.formId) ?? []), v])
        }
        for (const versions of foreignByForm.values()) {
          const newForm = await tx.form.create({
            data: { userId, tags: versions[0]!.form.tags ?? undefined },
          })
          for (const v of versions) {
            const newVersion = await tx.formVersion.create({
              data: {
                formId: newForm.id,
                name: v.name,
                version: v.version,
                schema: v.schema as Prisma.InputJsonValue,
                uiSchema: v.uiSchema ?? Prisma.JsonNull,
                semantics: v.semantics ?? Prisma.JsonNull,
              },
            })
            formVersionIdMap.set(v.id, newVersion.id)
          }
        }
        const mapFormVersion = (id: number | null | undefined) =>
          id ? formVersionIdMap.get(id) ?? id : undefined

        const newProject = await tx.project.create({
          data: {
            name: `${original.name} (Copy)`,
            description: original.description,
            formVersionId: mapFormVersion(original.formVersionId),
          },
        })

        // Containers (kanban columns)
        const containerIdMap = new Map<number, number>()
        for (const container of original.containers) {
          const newContainer = await tx.kanbanBoard.create({
            data: {
              name: container.name,
              containerOrder: container.containerOrder,
              projectId: newProject.id,
            },
          })
          containerIdMap.set(container.id, newContainer.id)
        }

        // Milestones (create first, then wire up parent/child)
        const milestoneIdMap = new Map<number, number>()
        for (const milestone of original.milestones) {
          const newMilestone = await tx.milestone.create({
            data: {
              name: milestone.name,
              description: milestone.description,
              projectId: newProject.id,
              tags: milestone.tags ?? undefined,
              startDate: milestone.startDate ?? undefined,
              endDate: milestone.endDate ?? undefined,
            },
          })
          milestoneIdMap.set(milestone.id, newMilestone.id)
        }
        for (const milestone of original.milestones) {
          if (milestone.children.length === 0) continue
          const newChildIds = milestone.children
            .map((c) => milestoneIdMap.get(c.id))
            .filter((cid): cid is number => cid !== undefined)
          await tx.milestone.update({
            where: { id: milestoneIdMap.get(milestone.id)! },
            data: { children: { connect: newChildIds.map((cid) => ({ id: cid })) } },
          })
        }

        // Roles
        const roleIdMap = new Map<number, number>()
        for (const role of original.roles) {
          const newRole = await tx.role.create({
            data: {
              name: role.name,
              description: role.description,
              taxonomy: role.taxonomy,
              projectId: newProject.id,
              userId,
            },
          })
          roleIdMap.set(role.id, newRole.id)
        }

        // Elements (create first, then wire up parent/child)
        const elementIdMap = new Map<number, number>()
        for (const element of original.elements) {
          const newElement = await tx.element.create({
            data: {
              name: element.name,
              description: element.description,
              projectId: newProject.id,
            },
          })
          elementIdMap.set(element.id, newElement.id)
        }
        for (const element of original.elements) {
          if (element.children.length === 0) continue
          const newChildIds = element.children
            .map((c) => elementIdMap.get(c.id))
            .filter((cid): cid is number => cid !== undefined)
          await tx.element.update({
            where: { id: elementIdMap.get(element.id)! },
            data: { children: { connect: newChildIds.map((cid) => ({ id: cid })) } },
          })
        }

        // ProjectMember and ProjectPrivilege for current user
        const projectMember = await tx.projectMember.create({
          data: {
            projectId: newProject.id,
            users: { connect: { id: userId } },
          },
        })
        await tx.projectPrivilege.create({
          data: { projectId: newProject.id, userId },
        })

        // Tasks
        for (const task of original.tasks) {
          const newContainerId = containerIdMap.get(task.containerId)
          if (!newContainerId) continue

          const newRoleIds = task.roles
            .map((r) => roleIdMap.get(r.id))
            .filter((rid): rid is number => rid !== undefined)

          await tx.task.create({
            data: {
              name: task.name,
              description: task.description,
              deadline: task.deadline ?? undefined,
              startDate: task.startDate ?? undefined,
              tags: task.tags ?? undefined,
              containerTaskOrder: task.containerTaskOrder,
              containerId: newContainerId,
              projectId: newProject.id,
              milestoneId: task.milestoneId ? milestoneIdMap.get(task.milestoneId) : undefined,
              formVersionId: mapFormVersion(task.formVersionId),
              status: "NOT_COMPLETED",
              autoAssignNew: task.autoAssignNew,
              anonymous: task.anonymous,
              anonymousResponses: task.anonymousResponses,
              elementId: task.elementId ? elementIdMap.get(task.elementId) : undefined,
              createdById: projectMember.id,
              roles:
                newRoleIds.length > 0
                  ? { connect: newRoleIds.map((rid) => ({ id: rid })) }
                  : undefined,
            },
          })
        }

        return newProject
      },
      { timeout: 60_000, maxWait: 10_000 }
    )
  }
)
