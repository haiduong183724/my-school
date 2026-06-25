import { z } from "zod"

export const teacherFormSchema = z.object({
  name: z.string().min(1, "Bắt buộc"),
  email: z.string().email("Email không hợp lệ"),
  password: z.string().optional().default(""),
  role: z.enum(["ADMIN", "TEACHER"]),
})

export type TeacherFormData = z.infer<typeof teacherFormSchema>
