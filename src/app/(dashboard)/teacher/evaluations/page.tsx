import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { EvaluationsShell } from "./_components/evaluations-shell"

export const metadata = { title: "Đánh giá" }

interface PageProps {
  searchParams: Promise<{ tab?: string; lessonId?: string; studentId?: string }>
}

export default async function EvaluationsPage({ searchParams }: PageProps) {
  const session = await auth()
  if (!session) redirect("/login")

  const teacherId = session.user.id
  const params = await searchParams
  const activeTab = (params.tab === "student" ? "student" : "entry") as "entry" | "student"
  const lessonId = params.lessonId
  const studentId = params.studentId

  // Always fetch: lesson list + student list for selectors
  const [lessons, students] = await Promise.all([
    prisma.lesson.findMany({
      where: {
        class: {
          academicYear: { isCurrent: true },
          teachers: { some: { userId: teacherId } },
        },
      },
      select: {
        id: true, title: true, date: true, domain: true,
        class: { select: { name: true } },
      },
      orderBy: { date: "desc" },
    }),
    prisma.student.findMany({
      where: {
        enrollments: {
          some: {
            class: {
              academicYear: { isCurrent: true },
              teachers: { some: { userId: teacherId } },
            },
          },
        },
      },
      select: { id: true, fullName: true },
      orderBy: { fullName: "asc" },
    }),
  ])

  // Fetch lesson data when a lesson is selected
  let lessonData = null
  if (lessonId) {
    const lesson = await prisma.lesson.findFirst({
      where: {
        id: lessonId,
        class: {
          academicYear: { isCurrent: true },
          teachers: { some: { userId: teacherId } },
        },
      },
      select: {
        id: true, title: true, domain: true, date: true,
        class: {
          select: {
            name: true,
            enrollments: {
              include: { student: { select: { id: true, fullName: true } } },
              orderBy: { student: { fullName: "asc" } },
            },
          },
        },
        evaluations: {
          select: { studentId: true, result: true, comment: true },
        },
      },
    })
    lessonData = lesson
  }

  // Fetch student history when a student is selected
  let studentData = null
  if (studentId) {
    const student = await prisma.student.findFirst({
      where: {
        id: studentId,
        enrollments: {
          some: {
            class: {
              academicYear: { isCurrent: true },
              teachers: { some: { userId: teacherId } },
            },
          },
        },
      },
      select: {
        id: true, fullName: true,
        evaluations: {
          select: {
            id: true, result: true, comment: true,
            lesson: {
              select: {
                id: true, title: true, domain: true, date: true,
                class: { select: { name: true } },
              },
            },
          },
          orderBy: { lesson: { date: "desc" } },
        },
      },
    })
    studentData = student
  }

  return (
    <EvaluationsShell
      activeTab={activeTab}
      lessons={lessons}
      students={students}
      selectedLessonId={lessonId}
      selectedStudentId={studentId}
      lessonData={lessonData}
      studentData={studentData}
    />
  )
}
