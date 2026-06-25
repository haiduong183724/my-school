"use client"

import { useRouter, usePathname } from "next/navigation"
import { ClipboardList, Users } from "lucide-react"
import { cn } from "@/lib/utils"
import { EvaluationEntry, type LessonData } from "./evaluation-entry"
import { StudentHistory, type StudentData } from "./student-history"
import { DOMAIN_LABELS } from "@/lib/utils"

interface LessonOption {
  id: string
  title: string
  date: Date | string
  domain: string
  class: { name: string }
}

interface StudentOption {
  id: string
  fullName: string
}

interface Props {
  activeTab: "entry" | "student"
  lessons: LessonOption[]
  students: StudentOption[]
  selectedLessonId?: string
  selectedStudentId?: string
  lessonData: LessonData | null
  studentData: StudentData | null
}

const SELECT_CLASS = "h-9 flex-1 max-w-sm rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"

export function EvaluationsShell({
  activeTab, lessons, students,
  selectedLessonId, selectedStudentId,
  lessonData, studentData,
}: Props) {
  const router = useRouter()
  const pathname = usePathname()

  function nav(params: Record<string, string | undefined>) {
    const sp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => { if (v) sp.set(k, v) })
    router.push(`${pathname}?${sp.toString()}`)
  }

  return (
    <div className="space-y-5 max-w-5xl">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Đánh giá học sinh</h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Nhập nhận xét theo bài học hoặc xem lịch sử đánh giá của từng học sinh
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-muted/50 p-1 rounded-lg w-fit border border-border/60">
        {([
          { key: "entry",   icon: ClipboardList, label: "Nhập nhận xét" },
          { key: "student", icon: Users,         label: "Xem theo học sinh" },
        ] as const).map(({ key, icon: Icon, label }) => (
          <button
            key={key}
            onClick={() => nav({ tab: key })}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors",
              activeTab === key
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Entry tab */}
      {activeTab === "entry" && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-foreground shrink-0">Bài học:</label>
            <select
              value={selectedLessonId ?? ""}
              onChange={(e) => nav({ tab: "entry", lessonId: e.target.value || undefined })}
              className={SELECT_CLASS}
            >
              <option value="">-- Chọn bài học --</option>
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {new Date(l.date).toLocaleDateString("vi-VN")} · {l.class.name} · {l.title}
                </option>
              ))}
            </select>
          </div>

          {lessonData ? (
            <EvaluationEntry key={lessonData.id} lessonData={lessonData} />
          ) : (
            <Empty icon={ClipboardList} text="Chọn một bài học để bắt đầu nhập đánh giá" />
          )}
        </div>
      )}

      {/* Student tab */}
      {activeTab === "student" && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-foreground shrink-0">Học sinh:</label>
            <select
              value={selectedStudentId ?? ""}
              onChange={(e) => nav({ tab: "student", studentId: e.target.value || undefined })}
              className={SELECT_CLASS}
            >
              <option value="">-- Chọn học sinh --</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName}</option>
              ))}
            </select>
          </div>

          {studentData ? (
            <StudentHistory studentData={studentData} />
          ) : (
            <Empty icon={Users} text="Chọn học sinh để xem lịch sử đánh giá" />
          )}
        </div>
      )}
    </div>
  )
}

function Empty({ icon: Icon, text }: { icon: React.ElementType; text: string }) {
  return (
    <div className="bg-card rounded-xl border border-border p-12 text-center">
      <Icon className="w-10 h-10 text-muted-foreground/25 mx-auto mb-3" />
      <p className="text-sm font-medium text-foreground">{text}</p>
    </div>
  )
}
