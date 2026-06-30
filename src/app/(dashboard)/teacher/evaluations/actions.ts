"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"

const VALID_RESULTS = new Set(["ACHIEVED", "PROGRESSING", "NOT_YET"])

export async function saveEvaluations(
  lessonId: string,
  entries: Array<{ studentId: string; result: string; comment: string }>
) {
  const session = await auth()
  if (!session) return { error: "Chưa đăng nhập" }

  // Verify teacher has access to this lesson's class
  const lesson = await prisma.lesson.findFirst({
    where: {
      id: lessonId,
      class: { teachers: { some: { userId: session.user.id } } },
    },
  })
  if (!lesson) return { error: "Bạn không có quyền đánh giá bài học này" }

  const toSave = entries.filter((e) => VALID_RESULTS.has(e.result))
  if (toSave.length === 0) return { error: "Chưa có đánh giá nào để lưu" }

  try {
    await Promise.all(
      toSave.map((entry) =>
        prisma.evaluation.upsert({
          where: {
            lessonId_studentId: { lessonId, studentId: entry.studentId },
          },
          update: {
            result: entry.result as any,
            comment: entry.comment.trim() || null,
            teacherId: session.user.id,
          },
          create: {
            lessonId,
            studentId: entry.studentId,
            teacherId: session.user.id,
            result: entry.result as any,
            comment: entry.comment.trim() || null,
          },
        })
      )
    )
    revalidatePath("/teacher/evaluations")
    return { success: true, count: toSave.length }
  } catch {
    return { error: "Lỗi hệ thống, thử lại sau" }
  }
}

// New evaluation flow: save evaluations then clear currentLesson for each student
export async function submitEvaluations(
  lessonId: string,
  entries: Array<{ studentId: string; result: string; comment: string }>
) {
  const session = await auth()
  if (!session) return { error: "Chưa đăng nhập" }

  const lesson = await prisma.lesson.findFirst({
    where: {
      id: lessonId,
      class: { teachers: { some: { userId: session.user.id } } },
    },
  })
  if (!lesson) return { error: "Bạn không có quyền đánh giá bài học này" }

  const toSave = entries.filter((e) => VALID_RESULTS.has(e.result))
  if (toSave.length === 0) return { error: "Chưa có đánh giá nào để lưu" }

  try {
    await Promise.all(
      toSave.map((entry) =>
        prisma.evaluation.upsert({
          where: { lessonId_studentId: { lessonId, studentId: entry.studentId } },
          update: {
            result: entry.result as any,
            comment: entry.comment.trim() || null,
            teacherId: session.user.id,
          },
          create: {
            lessonId,
            studentId: entry.studentId,
            teacherId: session.user.id,
            result: entry.result as any,
            comment: entry.comment.trim() || null,
          },
        })
      )
    )

    // Clear currentLesson for all evaluated students (they need a new lesson assigned)
    const studentIds = toSave.map((e) => e.studentId)
    await prisma.student.updateMany({
      where: {
        id: { in: studentIds },
        currentLessonId: lessonId,
      },
      data: { currentLessonId: null },
    })

    revalidatePath("/teacher/classes")
    revalidatePath("/teacher/evaluations")
    return { success: true, count: toSave.length }
  } catch {
    return { error: "Lỗi hệ thống, thử lại sau" }
  }
}
