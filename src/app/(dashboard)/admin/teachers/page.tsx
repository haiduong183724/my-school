import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { TeacherTable } from "./_components/teacher-table"

export const metadata = { title: "Giáo viên" }

export default async function TeachersPage() {
  const session = await auth()
  if (!session) redirect("/login")

  const teachers = await prisma.user.findMany({
    include: {
      classTeachers: {
        where: { class: { academicYear: { isCurrent: true } } },
        include: { class: { select: { name: true, gradeLevel: true } } },
        orderBy: { class: { name: "asc" } },
      },
    },
    orderBy: { name: "asc" },
  })

  return <TeacherTable teachers={teachers} currentUserId={session.user.id} />
}
