import { z } from "zod"

export const lessonSchema = z.object({
  title: z.string().min(1, "Bắt buộc"),
  domain: z.enum(["NGON_NGU", "GIAC_QUAN", "TOAN", "THUC_HANH", "VAN_HOA"]),
  classId: z.string().min(1, "Bắt buộc"),
  teacherId: z.string().min(1, "Bắt buộc"),
  date: z.string().min(1, "Bắt buộc"),
  objectives: z.string().optional().default(""),
  description: z.string().optional().default(""),
})

export type LessonFormData = z.infer<typeof lessonSchema>
