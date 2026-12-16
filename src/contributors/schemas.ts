import { z } from "zod"

export const DeleteContributorSchema = z.object({
  id: z.number(),
})

export const LeaveProjectSchema = z.object({
  projectId: z.number(),
})
