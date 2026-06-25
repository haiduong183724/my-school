import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { TeacherLessonTable } from "./_components/lesson-table"

export const metadata = { title: "Bài học" }

export default async function TeacherLessonsPage() {
  const session = await auth()
  if (!session) redirect("/login")

  const [lessons, myClasses, catalog] = await Promise.all([
    // All lessons for classes this teacher is assigned to
    prisma.lesson.findMany({
      where: {
        class: {
          academicYear: { isCurrent: true },
          teachers: { some: { userId: session.user.id } },
        },
      },
      include: {
        class: { select: { id: true, name: true } },
        teacher: { select: { id: true, name: true } },
        _count: { select: { evaluations: true } },
      },
      orderBy: { date: "desc" },
    }),
    prisma.class.findMany({
      where: {
        academicYear: { isCurrent: true },
        teachers: { some: { userId: session.user.id } },
      },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.lessonCatalog.findMany({
      orderBy: [{ domain: "asc" }, { lessonNum: "asc" }],
    }),
  ])

  return (
    <TeacherLessonTable
      lessons={lessons}
      myClasses={myClasses}
      currentUserId={session.user.id}
      catalog={catalog}
    />
  )
}
