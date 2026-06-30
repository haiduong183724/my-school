import { notFound, redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { GRADE_LEVEL_LABELS } from "@/lib/utils"
import { ClassStudents } from "./_components/class-students"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"

export const metadata = { title: "Danh sách học sinh" }

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function ClassDetailPage({ params }: PageProps) {
  const session = await auth()
  if (!session) redirect("/login")

  const { id } = await params

  const cls = await prisma.class.findFirst({
    where: {
      id,
      teachers: { some: { userId: session.user.id } },
      academicYear: { isCurrent: true },
    },
    include: {
      academicYear: { select: { name: true } },
      enrollments: {
        include: {
          student: {
            select: {
              id: true,
              fullName: true,
              code: true,
              currentLessonId: true,
              currentLesson: {
                select: { id: true, title: true, domain: true },
              },
            },
          },
        },
        orderBy: { student: { fullName: "asc" } },
      },
      lessons: {
        select: { id: true, title: true, domain: true, date: true },
        orderBy: [{ domain: "asc" }, { title: "asc" }],
      },
    },
  })

  if (!cls) notFound()

  const students = cls.enrollments.map((e) => e.student)

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-start gap-3">
        <Link
          href="/teacher"
          className="mt-0.5 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h2 className="text-lg font-semibold text-foreground">{cls.name}</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            {GRADE_LEVEL_LABELS[cls.gradeLevel]} · {cls.academicYear.name} · {students.length} học sinh
          </p>
        </div>
      </div>

      <ClassStudents
        classId={id}
        students={students}
        lessons={cls.lessons}
      />
    </div>
  )
}
