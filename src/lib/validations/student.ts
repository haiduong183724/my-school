import { z } from "zod"

export const studentSchema = z.object({
  code: z.string().optional().default(""),
  fullName: z.string().min(1, "Bắt buộc"),
  dateOfBirth: z.string().min(1, "Bắt buộc"),
  gender: z.enum(["MALE", "FEMALE"]),
  parentName: z.string().min(1, "Bắt buộc"),
  parentPhone: z.string().min(1, "Bắt buộc"),
  address: z.string().optional().default(""),
  note: z.string().optional().default(""),
})

export type StudentFormData = z.infer<typeof studentSchema>
