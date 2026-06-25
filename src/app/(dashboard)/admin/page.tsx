import { prisma } from "@/lib/db"
import { Users, School, GraduationCap, BookOpen } from "lucide-react"
import { Badge } from "@/components/ui/badge"

export const metadata = { title: "Tổng quan" }

export default async function AdminDashboard() {
  const [studentCount, classCount, teacherCount, lessonCount] =
    await Promise.all([
      prisma.student.count(),
      prisma.class.count({
        where: { academicYear: { isCurrent: true } },
      }),
      prisma.user.count({ where: { role: "TEACHER" } }),
      prisma.lesson.count({
        where: {
          date: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
      }),
    ])

  const currentYear = await prisma.academicYear.findFirst({
    where: { isCurrent: true },
  })

  const stats = [
    {
      label: "Học sinh",
      value: studentCount,
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      label: "Lớp học",
      value: classCount,
      icon: School,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      label: "Giáo viên",
      value: teacherCount,
      icon: GraduationCap,
      color: "text-violet-600",
      bg: "bg-violet-50",
    },
    {
      label: "Bài học tháng này",
      value: lessonCount,
      icon: BookOpen,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
  ]

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Tổng quan trường
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            {currentYear
              ? `Năm học ${currentYear.name}`
              : "Chưa có năm học hiện tại"}
          </p>
        </div>
        {currentYear && (
          <Badge variant="success" className="ml-auto">
            Năm học đang hoạt động
          </Badge>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="bg-card rounded-xl border border-border p-5"
          >
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${s.bg}`}
            >
              <s.icon className={`w-5 h-5 ${s.color}`} />
            </div>
            <p className="text-2xl font-bold text-foreground tabular-nums">
              {s.value}
            </p>
            <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Placeholder */}
      <div className="bg-card rounded-xl border border-border p-8 text-center">
        <p className="text-sm text-muted-foreground">
          Báo cáo chi tiết và hoạt động gần đây sẽ xuất hiện tại đây
        </p>
        <p className="text-xs text-muted-foreground/60 mt-1">Phase 4</p>
      </div>
    </div>
  )
}
