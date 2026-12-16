import { resolver } from "@blitzjs/rpc"
import db, { AutoAssignNew, CompletedAs } from "db"
import { AcceptInviteSchema } from "../schemas"
import sendNotification from "src/notifications/utils/sendNotification"
import { getPrivilegeText } from "src/core/utils/getPrivilegeText"
import { Routes } from "@blitzjs/next"

import { requireSelf, requireInviteAccess } from "src/projectprivileges/utils/requireAccess"
const parseFormerTeamIds = (value: unknown): number[] => {
  if (!Array.isArray(value)) return []
  return value
    .map((id) => {
      if (typeof id === "number") return id
      const parsed = Number(id)
      return Number.isFinite(parsed) ? parsed : null
    })
    .filter((id): id is number => id !== null)
}

export default resolver.pipe(
  resolver.zod(AcceptInviteSchema),
  resolver.authorize(),
  async ({ id, userId, invitationCode }, ctx) => {
    requireSelf(ctx, userId)
    await requireInviteAccess(ctx, id, {
      allowInvitee: true,
      allowManager: false,
      invitationCode,
    })
    // Find the invitation and related roles
    const invite = await db.invitation.findUnique({
      where: { id },
      include: { roles: true, pendingTeams: true },
    })
    if (!invite) throw new Error("Invitation not found")

    // A code can be entered from any account, including one already on the project
    const alreadyOn = await db.projectPrivilege.findFirst({
      where: { userId, projectId: invite.projectId },
      select: { id: true },
    })
    if (alreadyOn) throw new Error("You are already on this project.")

    let projectMember
    let formerTeamIds: number[] = []

    const reconnectFormerTeams = async (teamIds: number[]) => {
      if (teamIds.length === 0) return

      for (const teamId of teamIds) {
        try {
          await db.projectMember.update({
            where: { id: teamId },
            data: {
              users: {
                connect: { id: userId },
              },
            },
          })
        } catch (error) {
          console.error(
            `[acceptInvite] Failed to reconnect user ${userId} to team ${teamId}:`,
            error
          )
        }
      }
    }

    // A reassignment invitation restores the person's old membership. Someone else using its code
    // (from another account) must not take that record over, so they join as a new member.
    const reassignmentTarget = invite.reassignmentFor
      ? await db.projectMember.findFirst({
          where: { id: invite.reassignmentFor, users: { some: { id: userId } } },
        })
      : null

    if (reassignmentTarget) {
      formerTeamIds = parseFormerTeamIds(reassignmentTarget.formerTeamIds)

      // Restore the soft-deleted ProjectMember
      projectMember = await db.projectMember.update({
        where: { id: reassignmentTarget.id },
        data: {
          deleted: false,
          tags: invite.tags as any,
          formerTeamIds: formerTeamIds.length > 0 ? formerTeamIds : undefined,
        },
      })
    } else {
      // Check whether this user already has a soft-deleted ProjectMember for this project
      const existingProjectMember = await db.projectMember.findFirst({
        where: {
          projectId: invite.projectId,
          users: {
            some: { id: userId },
          },
        },
      })

      if (existingProjectMember) {
        formerTeamIds = parseFormerTeamIds(existingProjectMember.formerTeamIds)
        projectMember = await db.projectMember.update({
          where: { id: existingProjectMember.id },
          data: {
            deleted: false,
            tags: invite.tags as any,
            formerTeamIds: formerTeamIds.length > 0 ? formerTeamIds : undefined,
          },
        })
      } else {
        // Create a new ProjectMember for fresh invitations
        projectMember = await db.projectMember.create({
          data: {
            users: {
              connect: { id: userId },
            },
            projectId: invite.projectId,
            tags: invite.tags as any,
          },
        })
      }
    }

    await reconnectFormerTeams(formerTeamIds)

    // Join any teams the invited person was pre-assigned to
    if (invite.pendingTeams && invite.pendingTeams.length > 0) {
      for (const team of invite.pendingTeams) {
        try {
          await db.projectMember.update({
            where: { id: team.id },
            data: { users: { connect: { id: userId } } },
          })
        } catch (error) {
          console.error(
            `[acceptInvite] Failed to add user ${userId} to pre-assigned team ${team.id}:`,
            error
          )
        }
      }
    }

    // Create the project privilege
    const projectPrivilege = await db.projectPrivilege.create({
      data: {
        userId: userId,
        projectId: invite.projectId,
        privilege: invite.privilege,
      },
    })

    // Assign roles to the project member
    if (invite.roles && invite.roles.length > 0) {
      await db.projectMember.update({
        where: { id: projectMember.id },
        data: {
          roles: {
            connect: invite.roles.map((role) => ({ id: role.id })),
          },
        },
      })
    }

    // --- Auto-assign this member to tasks marked for contributors or all ---

    const tasksToAutoAssign = await db.task.findMany({
      where: {
        projectId: invite.projectId,
        autoAssignNew: { in: [AutoAssignNew.ALL, AutoAssignNew.CONTRIBUTOR] },
      },
      select: {
        id: true,
        name: true,
        deadline: true,
        autoAssignNew: true,
        createdBy: { include: { users: true } },
      },
    })

    try {
      if (tasksToAutoAssign.length > 0) {
        await Promise.all(
          tasksToAutoAssign.map((t) =>
            db.task.update({
              where: { id: t.id },
              data: {
                assignedMembers: { connect: { id: projectMember.id } },
              },
            })
          )
        )

        // Create TaskLog entries for these auto-assignments
        await Promise.all(
          tasksToAutoAssign.map((t) =>
            db.taskLog.create({
              data: {
                taskId: t.id,
                assignedToId: projectMember.id,
                completedAs: CompletedAs.INDIVIDUAL,
              },
            })
          )
        )

        // Send a notification for each auto-assigned task
        await Promise.all(
          tasksToAutoAssign.map(async (t) => {
            const createdByUsername = t.createdBy?.users?.[0]
              ? t.createdBy.users[0].firstName && t.createdBy.users[0].lastName
                ? `${t.createdBy.users[0].firstName} ${t.createdBy.users[0].lastName}`
                : t.createdBy.users[0].username
              : "Auto Assigned"

            await sendNotification(
              {
                templateId: "taskAssigned",
                recipients: [userId],
                data: {
                  taskName: t.name || "Unnamed Task",
                  createdBy: createdByUsername,
                  deadline: t.deadline || null,
                },
                projectId: invite.projectId,
                routeData: {
                  path: Routes.ShowTaskPage({ projectId: invite.projectId, taskId: t.id }).href,
                },
              }
              // No ctx: these tasks are news to the person joining
            )
          })
        )
      }
    } catch (err) {
      console.error("[acceptInvite] Auto-assign flow error", err)
    }
    // --- end auto-assign block ---

    // Get information for the notification
    const project = await db.project.findFirst({ where: { id: invite.projectId } })
    if (!project) throw new Error("Project not found")

    // Send notification
    await sendNotification(
      {
        templateId: "addedToProject",
        recipients: [userId],
        data: {
          projectName: project.name,
          addedBy: invite.addedBy,
          privilege: getPrivilegeText(projectPrivilege.privilege),
        },
        projectId: project.id,
        routeData: {
          path: Routes.InvitesPage().href,
        },
      },
      ctx
    )

    // Delete this specific invitation by id so it can only be used once
    await db.invitation.delete({
      where: { id: invite.id },
    })

    return project
  }
)
