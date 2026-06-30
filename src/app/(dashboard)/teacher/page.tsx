import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { School, Users, ClipboardList } from "lucide-react"
import { GRADE_LEVEL_LABELS } from "@/lib/utils"
import Link from "next/link"

export const metadata = { title: "Lớp của tôi" }

export default async function TeacherDashboard() {
  const session = await auth()
  if (!session) redirect("/login")

  const myClasses = await prisma.class.findMany({
    where: {
      teachers: { some: { userId: session.user.id } },
      academicYear: { isCurrent: true },
    },
    include: {
      academicYear: { select: { name: true } },
      _count: {
        select: { enrollments: true, lessons: true },
      },
    },
    orderBy: { name: "asc" },
  })

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Lớp của tôi</h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Các lớp được phân công trong năm học hiện tại
        </p>
      </div>

      {myClasses.length === 0 ? (
        <div className="bg-card rounded-xl border border-border p-12 text-center">
          <School className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-sm font-medium text-foreground">
            Chưa có lớp nào
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Liên hệ quản trị viên để được phân công lớp
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {myClasses.map((cls) => (
            <Link
              key={cls.id}
              href={`/teacher/classes/${cls.id}`}
              className="bg-card rounded-xl border border-border p-5 hover:border-primary/50 hover:shadow-sm transition-all cursor-pointer group block"
            >
              {/* Icon */}
              <div className="w-9 h-9 bg-primary/10 rounded-lg flex items-center justify-center mb-4 group-hover:bg-primary/15 transition-colors">
                <School className="w-5 h-5 text-primary" />
              </div>

              {/* Info */}
              <h3 className="font-semibold text-foreground text-[15px]">
                {cls.name}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {GRADE_LEVEL_LABELS[cls.gradeLevel]} · {cls.academicYear.name}
              </p>

              {/* Counts */}
              <div className="flex gap-4 mt-4 pt-4 border-t border-border">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Users className="w-3.5 h-3.5" />
                  <span>{cls._count.enrollments} học sinh</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <ClipboardList className="w-3.5 h-3.5" />
                  <span>{cls._count.lessons} bài học</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
