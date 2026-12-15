import { z } from "zod"
import { EmailFrequency } from "db"

export const email = z
  .string()
  .email()
  .transform((str) => str.toLowerCase().trim())

export const FormProfileSchema = z.object({
  email,
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  institution: z.string().nullable(),
  username: z.string().min(3),
  language: z.string(),
  gravatar: z
    .string()
    .email()
    .transform((str) => str.toLowerCase().trim())
    .nullable(),
  tooltips: z.boolean(),
  notifyOwnActivity: z.boolean(),
  hideDoneTasks: z.boolean(),
  emailProjectActivityFrequency: z.nativeEnum(EmailFrequency),
  emailOverdueTaskFrequency: z.nativeEnum(EmailFrequency),
})

export const UpdateUserSchema = z.object({
  email,
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  institution: z.string().nullable(),
  username: z.string().min(3),
  language: z.string(),
  gravatar: z
    .string()
    .email()
    .transform((str) => str.toLowerCase().trim())
    .nullable(),
  tooltips: z.boolean(),
  notifyOwnActivity: z.boolean(),
  hideDoneTasks: z.boolean(),
  emailProjectActivityFrequency: z.nativeEnum(EmailFrequency),
  emailOverdueTaskFrequency: z.nativeEnum(EmailFrequency),
})
