"use server"

import { revalidatePath } from "next/cache"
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

export async function createLesson(raw: unknown) {
  const parsed = lessonSchema.safeParse(raw)
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors }

  try {
    const lesson = await prisma.lesson.create({ data: toDbData(parsed.data) })
    revalidatePath("/admin/lessons")
    return { success: true, lesson }
  } catch {
    return { error: { _form: ["Lỗi hệ thống, thử lại sau"] } }
  }
}

export async function updateLesson(id: string, raw: unknown) {
  const parsed = lessonSchema.safeParse(raw)
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors }

  try {
    const lesson = await prisma.lesson.update({ where: { id }, data: toDbData(parsed.data) })
    revalidatePath("/admin/lessons")
    return { success: true, lesson }
  } catch {
    return { error: { _form: ["Lỗi hệ thống, thử lại sau"] } }
  }
}

export async function deleteLesson(id: string) {
  try {
    await prisma.lesson.delete({ where: { id } })
    revalidatePath("/admin/lessons")
    return { success: true }
  } catch {
    return { error: "Không thể xóa bài học này" }
  }
}
