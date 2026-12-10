// Shared sender for the cron mailers. They call Resend directly because /api/send-email
// requires a signed-in user, which a cron job doesn't have.
// Load .env.local before calling this. Set DRY_RUN=1 to log recipients without sending.
import { Resend } from "resend"

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const PAUSE_MS = 600 // between sends, to stay under Resend's per-second limit
const MAX_ATTEMPTS = 5 // the daily and weekly jobs share that limit if they overlap

let resend

export async function sendEmail(msg) {
  if (process.env.DRY_RUN) {
    console.log(`[Mailer][dry run] Would send "${msg.subject}" to ${msg.to}`)
    return
  }

  resend ??= new Resend(process.env.RESEND_API_KEY)

  for (let attempt = 1; ; attempt++) {
    const { error } = await resend.emails.send(msg)
    await delay(PAUSE_MS)

    if (!error) return
    if (error.name !== "rate_limit_exceeded" || attempt === MAX_ATTEMPTS) {
      throw new Error(`${error.name}: ${error.message}`)
    }
    await delay(1000 * attempt)
  }
}
