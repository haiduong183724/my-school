import { prisma } from "@/lib/db"
import { StudentTable } from "./_components/student-table"

export const metadata = { title: "Học sinh" }

export default async function StudentsPage() {
  const students = await prisma.student.findMany({
    include: {
      enrollments: {
        where: { class: { academicYear: { isCurrent: true } } },
        include: { class: { select: { name: true } } },
        take: 1,
        orderBy: { enrolledAt: "desc" },
      },
    },
    orderBy: { fullName: "asc" },
  })

  return <StudentTable students={students} />
}
