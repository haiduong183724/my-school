import { z } from "zod"

export const classSchema = z.object({
  name: z.string().min(1, "Bắt buộc"),
  gradeLevel: z.enum(["NHA_TRE", "MAU_GIAO_BE", "MAU_GIAO_NHO", "MAU_GIAO_LON"]),
  capacity: z.string().optional().default("30"),
})

export type ClassFormData = z.infer<typeof classSchema>
