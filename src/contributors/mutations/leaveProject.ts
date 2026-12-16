import { resolver } from "@blitzjs/rpc"
import db from "db"
import { LeaveProjectSchema } from "../schemas"
import { removeContributor } from "../utils/removeContributor"
import { notifyManagersOfDeparture } from "../utils/notifyManagersOfDeparture"

// Anyone can take themselves out of a project. Who is leaving comes from the session, never from
// the browser.
export default resolver.pipe(
  resolver.zod(LeaveProjectSchema),
  resolver.authorize(),
  async ({ projectId }, ctx) => {
    const member = await db.projectMember.findFirst({
      where: {
        projectId,
        name: null, // the person's own row, not a team
        deleted: false,
        users: { some: { id: ctx.session.userId! } },
      },
      select: { id: true },
    })
    if (!member) throw new Error("You are not a member of this project.")

    const removed = await removeContributor(member.id, ctx)

    // They have already left, so a failed message must not look like a failure to leave
    try {
      await notifyManagersOfDeparture(projectId, ctx.session.userId!)
    } catch (error) {
      console.error("[leaveProject] Could not notify the project managers", error)
    }

    return removed
  }
)
