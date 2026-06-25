"use server"

import { revalidatePath } from "next/cache"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/db"
import { teacherFormSchema, TeacherFormData } from "@/lib/validations/teacher"

export async function createTeacher(raw: unknown) {
  const parsed = teacherFormSchema.safeParse(raw)
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors }

  const { name, email, password, role } = parsed.data
  if (!password || password.length < 6) {
    return { error: { password: ["Tối thiểu 6 ký tự"] } }
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10)
    const user = await prisma.user.create({ data: { name, email, passwordHash, role } })
    revalidatePath("/admin/teachers")
    return { success: true, user }
  } catch (e: any) {
    if (e.code === "P2002") return { error: { email: ["Email đã tồn tại"] } }
    return { error: { _form: ["Lỗi hệ thống, thử lại sau"] } }
  }
}

export async function updateTeacher(id: string, raw: unknown) {
  const parsed = teacherFormSchema.safeParse(raw)
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors }

  const { name, email, password, role } = parsed.data
  if (password && password.length < 6) {
    return { error: { password: ["Tối thiểu 6 ký tự"] } }
  }

  try {
    const data: any = { name, email, role }
    if (password) {
      data.passwordHash = await bcrypt.hash(password, 10)
    }
    const user = await prisma.user.update({ where: { id }, data })
    revalidatePath("/admin/teachers")
    return { success: true, user }
  } catch (e: any) {
    if (e.code === "P2002") return { error: { email: ["Email đã tồn tại"] } }
    return { error: { _form: ["Lỗi hệ thống, thử lại sau"] } }
  }
}

export async function deleteTeacher(id: string) {
  try {
    await prisma.user.delete({ where: { id } })
    revalidatePath("/admin/teachers")
    return { success: true }
  } catch {
    return { error: "Không thể xóa (tài khoản có dữ liệu bài học hoặc đánh giá)" }
  }
}
