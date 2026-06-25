import { notFound, redirect } from "next/navigation"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { StudentProfile } from "./_components/student-profile"

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const student = await prisma.student.findUnique({ where: { id }, select: { fullName: true } })
  return { title: student?.fullName ?? "Hồ sơ học sinh" }
}

export default async function StudentProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const session = await auth()
  if (!session || session.user.role !== "ADMIN") redirect("/login")

  const student = await prisma.student.findUnique({
    where: { id },
    include: {
      enrollments: {
        include: {
          class: {
            select: {
              id: true,
              name: true,
              gradeLevel: true,
              academicYear: { select: { name: true, isCurrent: true } },
            },
          },
        },
        orderBy: { enrolledAt: "desc" },
      },
      evaluations: {
        include: {
          lesson: {
            select: {
              title: true,
              domain: true,
              date: true,
              class: { select: { name: true } },
            },
          },
        },
        orderBy: { lesson: { date: "desc" } },
      },
    },
  })

  if (!student) notFound()

  return (
    <div className="max-w-5xl space-y-5">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/admin/students" className="flex items-center gap-1 hover:text-foreground transition-colors">
          <ChevronLeft className="w-4 h-4" />
          Học sinh
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium">{student.fullName}</span>
      </div>

      <StudentProfile student={student} />
    </div>
  )
}
