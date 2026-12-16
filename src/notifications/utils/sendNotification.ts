import { z } from "zod"
import db from "db"
import { getDynamicSchema } from "../schemas"
import { compileTemplate } from "./compileTemplate"

const routeDataSchema = z.object({
  path: z.string(), // Required path to the page
  params: z.record(z.any()).optional(), // Optional route parameters
})

const sendNotificationSchema = z.object({
  templateId: z.string(),
  recipients: z.array(z.number()),
  projectId: z.number().optional(),
  data: z.any(), // This will be validated dynamically based on the notification template that is being used
  routeData: routeDataSchema.optional(), // Dynamic routing data for the notification
})

export type SendNotificationInput = z.input<typeof sendNotificationSchema>

type ActorContext = { session?: { userId?: number | null } }

async function withoutOptedOutActor(recipients: number[], actorId?: number | null) {
  if (!actorId || !recipients.includes(actorId)) return recipients

  const actor = await db.user.findUnique({
    where: { id: actorId },
    select: { notifyOwnActivity: true },
  })

  return actor?.notifyOwnActivity === false ? recipients.filter((id) => id !== actorId) : recipients
}

// Creates a notification for the given people.
//
// This is deliberately a plain function and NOT a Blitz mutation: anything in a `mutations`
// folder is an endpoint the browser can call, and this one can notify anybody with a message of
// the caller's choosing. It is only for server code that has already checked who is acting (the
// task, comment, team, invite and project mutations). The second argument is accepted so those
// calls can keep passing their context.
//
// Passing the context also marks the signed-in person as the one who did the thing: they are left
// off the recipients if they have turned off notifications about their own activity. Leave it out
// for news that should reach them even though their action set it off.
export async function sendNotification(input: SendNotificationInput, ctx?: ActorContext) {
  const { templateId, data, routeData, recipients, projectId } = sendNotificationSchema.parse(input)

  try {
    // Validate the data against the dynamic schema
    const dynamicSchema = getDynamicSchema(templateId)
    const validationResult = dynamicSchema.safeParse(data)

    if (!validationResult.success) {
      const errorMessage = validationResult.error.errors
        .map((error) => JSON.stringify(error))
        .join(", ")
      throw new Error(`Data validation failed for template: ${templateId}. Errors: ${errorMessage}`)
    }

    // Compiling the message
    const message = await compileTemplate(templateId, validationResult.data)

    const finalRecipients = await withoutOptedOutActor(recipients, ctx?.session?.userId)
    // Nobody left to tell
    if (recipients.length > 0 && finalRecipients.length === 0) return null

    const notification = await db.notification.create({
      data: {
        message: message,
        recipients: {
          connect: finalRecipients.map((id) => ({ id })),
        },
        ...(projectId ? { projectId } : {}),
        routeData,
        source: "STAPLE",
      },
    })

    return notification
  } catch (error) {
    console.error("Error sending notification:", error)
    throw error
  }
}

export default sendNotification
