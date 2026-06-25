import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { ClassTable } from "./_components/class-table"

export const metadata = { title: "Lớp học" }

export default async function ClassesPage() {
  const session = await auth()
  if (!session || session.user.role !== "ADMIN") redirect("/login")

  const currentYear = await prisma.academicYear.findFirst({ where: { isCurrent: true } })

  if (!currentYear) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="text-base font-medium text-foreground">Chưa có năm học hiện tại</p>
        <p className="text-sm text-muted-foreground mt-1">
          Vui lòng tạo và kích hoạt một năm học trước khi quản lý lớp học.
        </p>
      </div>
    )
  }

  const [classes, allStudents, allTeachers] = await Promise.all([
    prisma.class.findMany({
      where: { academicYearId: currentYear.id },
      include: {
        _count: { select: { lessons: true } },
        enrollments: {
          include: { student: { select: { id: true, fullName: true, code: true } } },
          orderBy: { student: { fullName: "asc" } },
        },
        teachers: {
          include: { user: { select: { id: true, name: true, email: true } } },
          orderBy: { assignedRole: "asc" },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.student.findMany({
      select: { id: true, fullName: true, code: true },
      orderBy: { fullName: "asc" },
    }),
    prisma.user.findMany({
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    }),
  ])

  return (
    <div className="max-w-5xl">
      <ClassTable
        classes={classes}
        allStudents={allStudents}
        allTeachers={allTeachers}
        currentAcademicYearId={currentYear.id}
      />
    </div>
  )
}
