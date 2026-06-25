import { prisma } from "@/lib/db"
import { AdminLessonTable } from "./_components/lesson-table"

export const metadata = { title: "Bài học" }

export default async function AdminLessonsPage() {
  const [lessons, classes, teachers, catalog] = await Promise.all([
    prisma.lesson.findMany({
      where: { class: { academicYear: { isCurrent: true } } },
      include: {
        class: { select: { id: true, name: true } },
        teacher: { select: { id: true, name: true } },
        _count: { select: { evaluations: true } },
      },
      orderBy: { date: "desc" },
    }),
    prisma.class.findMany({
      where: { academicYear: { isCurrent: true } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.lessonCatalog.findMany({
      orderBy: [{ domain: "asc" }, { lessonNum: "asc" }],
    }),
  ])

  return <AdminLessonTable lessons={lessons} classes={classes} teachers={teachers} catalog={catalog} />
}
