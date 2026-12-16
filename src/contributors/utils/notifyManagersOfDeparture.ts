import db from "db"
import { Routes } from "@blitzjs/next"
import sendNotification from "src/notifications/utils/sendNotification"

// Call after the person has been removed, so that they are no longer among the managers, and so
// the removal doesn't mark this message about them as naming a former contributor.
export async function notifyManagersOfDeparture(projectId: number, userId: number) {
  const [user, project, managers] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: { firstName: true, lastName: true, username: true },
    }),
    db.project.findUnique({ where: { id: projectId }, select: { name: true } }),
    db.projectPrivilege.findMany({
      where: { projectId, privilege: "PROJECT_MANAGER", userId: { not: userId } },
      select: { userId: true },
    }),
  ])
  if (!user || !project || managers.length === 0) return

  const memberName =
    user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.username

  await sendNotification({
    templateId: "leftProject",
    recipients: managers.map((manager) => manager.userId),
    data: { memberName, projectName: project.name },
    projectId,
    routeData: { path: Routes.ContributorsPage({ projectId }).href },
  })
}
