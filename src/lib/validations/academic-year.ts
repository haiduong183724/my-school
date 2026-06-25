import { z } from "zod"

export const academicYearSchema = z.object({
  name: z.string().min(1, "Bắt buộc"),
  startDate: z.string().min(1, "Bắt buộc"),
  endDate: z.string().min(1, "Bắt buộc"),
})

export type AcademicYearFormData = z.infer<typeof academicYearSchema>
