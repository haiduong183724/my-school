"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { lessonSchema, LessonFormData } from "@/lib/validations/lesson"

function toDbData(data: LessonFormData) {
  return {
    title: data.title.trim(),
    domain: data.domain,
    classId: data.classId,
    teacherId: data.teacherId,
    date: new Date(data.date),
    objectives: data.objectives?.trim() || null,
    description: data.description?.trim() || null,
  }
}

async function assertTeacherOwnsClass(teacherId: string, classId: string) {
  const ct = await prisma.classTeacher.findFirst({
    where: { userId: teacherId, classId },
  })
  return !!ct
}

export async function createLessonAsTeacher(raw: unknown) {
  const session = await auth()
  if (!session) return { error: { _form: ["Chưa đăng nhập"] } }

  const parsed = lessonSchema.safeParse(raw)
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors }

  const owns = await assertTeacherOwnsClass(session.user.id, parsed.data.classId)
  if (!owns) return { error: { classId: ["Bạn không phụ trách lớp này"] } }

  // Force teacherId to current user
  const data = { ...toDbData(parsed.data), teacherId: session.user.id }
  try {
    const lesson = await prisma.lesson.create({ data })
    revalidatePath("/teacher/lessons")
    return { success: true, lesson }
  } catch {
    return { error: { _form: ["Lỗi hệ thống, thử lại sau"] } }
  }
}

export async function updateLessonAsTeacher(id: string, raw: unknown) {
  const session = await auth()
  if (!session) return { error: { _form: ["Chưa đăng nhập"] } }

  const parsed = lessonSchema.safeParse(raw)
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors }

  // Verify teacher owns this lesson
  const lesson = await prisma.lesson.findUnique({ where: { id }, select: { teacherId: true } })
  if (!lesson || lesson.teacherId !== session.user.id) {
    return { error: { _form: ["Bạn không có quyền sửa bài học này"] } }
  }

  const data = { ...toDbData(parsed.data), teacherId: session.user.id }
  try {
    const updated = await prisma.lesson.update({ where: { id }, data })
    revalidatePath("/teacher/lessons")
    return { success: true, lesson: updated }
  } catch {
    return { error: { _form: ["Lỗi hệ thống, thử lại sau"] } }
  }
}

export async function deleteLessonAsTeacher(id: string) {
  const session = await auth()
  if (!session) return { error: "Chưa đăng nhập" }

  const lesson = await prisma.lesson.findUnique({ where: { id }, select: { teacherId: true } })
  if (!lesson || lesson.teacherId !== session.user.id) {
    return { error: "Bạn không có quyền xóa bài học này" }
  }

  try {
    await prisma.lesson.delete({ where: { id } })
    revalidatePath("/teacher/lessons")
    return { success: true }
  } catch {
    return { error: "Không thể xóa bài học này" }
  }
}
