"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { ClipboardList, BookOpen, X, Check } from "lucide-react"
import { assignLesson } from "../actions"
import { DOMAIN_LABELS } from "@/lib/utils"
import { cn } from "@/lib/utils"

interface CurrentLesson {
  id: string
  title: string
  domain: string
}

interface Student {
  id: string
  fullName: string
  code: string | null
  currentLessonId: string | null
  currentLesson: CurrentLesson | null
}

interface Lesson {
  id: string
  title: string
  domain: string
  date: Date | string
}

interface Props {
  classId: string
  students: Student[]
  lessons: Lesson[]
}

const DOMAIN_STYLE: Record<string, string> = {
  NGON_NGU:  "bg-violet-50 text-violet-700 border-violet-200",
  GIAC_QUAN: "bg-blue-50 text-blue-700 border-blue-200",
  TOAN:      "bg-emerald-50 text-emerald-700 border-emerald-200",
  THUC_HANH: "bg-amber-50 text-amber-700 border-amber-200",
  VAN_HOA:   "bg-rose-50 text-rose-700 border-rose-200",
}

function AssignLessonModal({
  student,
  lessons,
  onClose,
}: {
  student: Student
  lessons: Lesson[]
  onClose: () => void
}) {
  const [isPending, startTransition] = useTransition()
  const [selectedLessonId, setSelectedLessonId] = useState(student.currentLessonId ?? "")
  const [error, setError] = useState<string | null>(null)

  function handleSave() {
    setError(null)
    startTransition(async () => {
      const res = await assignLesson(student.id, selectedLessonId || null)
      if (res.error) {
        setError(res.error)
      } else {
        onClose()
      }
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-card border border-border rounded-xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-foreground">Gán bài học</h3>
            <p className="text-xs text-muted-foreground mt-0.5">{student.fullName}</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-foreground block mb-1.5">
              Bài học hiện tại
            </label>
            <select
              value={selectedLessonId}
              onChange={(e) => setSelectedLessonId(e.target.value)}
              className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="">-- Không có bài học --</option>
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title} · {DOMAIN_LABELS[l.domain]}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          <div className="flex gap-2 justify-end pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm rounded-md border border-border hover:bg-muted transition-colors"
            >
              Hủy
            </button>
            <button
              onClick={handleSave}
              disabled={isPending}
              className="px-4 py-2 text-sm rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center gap-1.5"
            >
              {isPending ? "Đang lưu..." : (
                <><Check className="w-3.5 h-3.5" /> Lưu</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export function ClassStudents({ classId, students, lessons }: Props) {
  const [assigningStudent, setAssigningStudent] = useState<Student | null>(null)

  if (students.length === 0) {
    return (
      <div className="bg-card rounded-xl border border-border p-12 text-center">
        <BookOpen className="w-10 h-10 text-muted-foreground/25 mx-auto mb-3" />
        <p className="text-sm font-medium text-foreground">Lớp chưa có học sinh</p>
      </div>
    )
  }

  return (
    <>
      {assigningStudent && (
        <AssignLessonModal
          student={assigningStudent}
          lessons={lessons}
          onClose={() => setAssigningStudent(null)}
        />
      )}

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-8">#</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">Học sinh</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">Bài học đang học</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-52">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {students.map((student, idx) => (
                <tr key={student.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3.5 text-xs text-muted-foreground tabular-nums">{idx + 1}</td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-foreground">{student.fullName}</p>
                    {student.code && (
                      <p className="text-xs text-muted-foreground mt-0.5">{student.code}</p>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    {student.currentLesson ? (
                      <span className={cn(
                        "inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded border font-medium",
                        DOMAIN_STYLE[student.currentLesson.domain]
                      )}>
                        {student.currentLesson.title}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground italic">Chưa có bài học</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      {student.currentLesson ? (
                        <Link
                          href={`/teacher/evaluations/new?lessonId=${student.currentLessonId}&studentId=${student.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                        >
                          <ClipboardList className="w-3 h-3" />
                          Nhận xét
                        </Link>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-muted text-muted-foreground cursor-not-allowed">
                          <ClipboardList className="w-3 h-3" />
                          Nhận xét
                        </span>
                      )}
                      <button
                        onClick={() => setAssigningStudent(student)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-border hover:bg-muted transition-colors text-foreground"
                      >
                        <BookOpen className="w-3 h-3" />
                        Gán bài học
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
