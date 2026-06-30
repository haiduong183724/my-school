"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"

export async function assignLesson(studentId: string, lessonId: string | null) {
  const session = await auth()
  if (!session) return { error: "Chưa đăng nhập" }

  // Verify teacher has access to this student (through their classes)
  const student = await prisma.student.findFirst({
    where: {
      id: studentId,
      enrollments: {
        some: {
          class: {
            academicYear: { isCurrent: true },
            teachers: { some: { userId: session.user.id } },
          },
        },
      },
    },
  })
  if (!student) return { error: "Không tìm thấy học sinh" }

  // If assigning a lesson, verify teacher has access to it
  if (lessonId) {
    const lesson = await prisma.lesson.findFirst({
      where: {
        id: lessonId,
        class: { teachers: { some: { userId: session.user.id } } },
      },
    })
    if (!lesson) return { error: "Không tìm thấy bài học" }
  }

  await prisma.student.update({
    where: { id: studentId },
    data: { currentLessonId: lessonId },
  })

  revalidatePath("/teacher/classes")
  return { success: true }
}
