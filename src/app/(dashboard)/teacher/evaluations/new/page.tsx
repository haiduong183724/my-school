import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { EvaluationNewForm } from "./_components/evaluation-new-form"

export const metadata = { title: "Nhận xét học sinh" }

interface PageProps {
  searchParams: Promise<{ lessonId?: string; studentId?: string }>
}

export default async function EvaluationNewPage({ searchParams }: PageProps) {
  const session = await auth()
  if (!session) redirect("/login")

  const { lessonId, studentId } = await searchParams
  const teacherId = session.user.id

  // If studentId given but no lessonId, try to get student's current lesson
  let resolvedLessonId = lessonId
  if (studentId && !lessonId) {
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
      select: { currentLessonId: true },
    })
    resolvedLessonId = student?.currentLessonId ?? undefined
  }

  const [lessons, students] = await Promise.all([
    prisma.lesson.findMany({
      where: {
        class: {
          academicYear: { isCurrent: true },
          teachers: { some: { userId: teacherId } },
        },
      },
      select: {
        id: true, title: true, domain: true, date: true,
        class: { select: { id: true, name: true } },
      },
      orderBy: [{ class: { name: "asc" } }, { title: "asc" }],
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
      select: { id: true, fullName: true, currentLessonId: true },
      orderBy: { fullName: "asc" },
    }),
  ])

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-start gap-3">
        <Link
          href={studentId ? `/teacher/classes/${lessons.find((l) => l.id === resolvedLessonId)?.class.id ?? ""}` : "/teacher"}
          className="mt-0.5 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h2 className="text-lg font-semibold text-foreground">Nhận xét học sinh</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Chọn bài học và học sinh cần nhận xét
          </p>
        </div>
      </div>

      <EvaluationNewForm
        lessons={lessons}
        allStudents={students}
        initialLessonId={resolvedLessonId}
        initialStudentId={studentId}
      />
    </div>
  )
}
