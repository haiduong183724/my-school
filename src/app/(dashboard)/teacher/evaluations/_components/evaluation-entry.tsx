"use client"

import { useState, useEffect, useTransition } from "react"
import { useRouter } from "next/navigation"
import { saveEvaluations } from "../actions"
import { DOMAIN_LABELS, EVAL_RESULT_LABELS, formatDate } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface StudentEval {
  result: string
  comment: string
}

const RESULT_BTN: Record<string, { active: string; idle: string }> = {
  ACHIEVED:    { active: "bg-emerald-600 text-white border-emerald-600", idle: "border-emerald-500 text-emerald-700 hover:bg-emerald-50" },
  PROGRESSING: { active: "bg-amber-500  text-white border-amber-500",   idle: "border-amber-400  text-amber-700  hover:bg-amber-50"  },
  NOT_YET:     { active: "bg-red-500    text-white border-red-500",     idle: "border-red-400    text-red-700    hover:bg-red-50"    },
}

const DOMAIN_STYLE: Record<string, string> = {
  NGON_NGU:  "bg-violet-50 text-violet-700",
  GIAC_QUAN: "bg-blue-50 text-blue-700",
  TOAN:      "bg-emerald-50 text-emerald-700",
  THUC_HANH: "bg-amber-50 text-amber-700",
  VAN_HOA:   "bg-rose-50 text-rose-700",
}

export interface LessonData {
  id: string
  title: string
  domain: string
  date: Date | string
  class: {
    name: string
    enrollments: Array<{ student: { id: string; fullName: string } }>
  }
  evaluations: Array<{ studentId: string; result: string; comment: string | null }>
}

function initState(lessonData: LessonData): Record<string, StudentEval> {
  const state: Record<string, StudentEval> = {}
  for (const { student } of lessonData.class.enrollments) {
    const existing = lessonData.evaluations.find((e) => e.studentId === student.id)
    state[student.id] = { result: existing?.result ?? "", comment: existing?.comment ?? "" }
  }
  return state
}

export function EvaluationEntry({ lessonData }: { lessonData: LessonData }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [evals, setEvals] = useState<Record<string, StudentEval>>(() => initState(lessonData))
  const [saveMsg, setSaveMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null)

  // Re-init when lessonData changes (router.refresh after save)
  useEffect(() => { setEvals(initState(lessonData)) }, [lessonData.id]) // eslint-disable-line

  const students = lessonData.class.enrollments.map((e) => e.student)
  const evaluatedCount = Object.values(evals).filter((e) => e.result).length

  function toggleResult(studentId: string, result: string) {
    setEvals((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], result: prev[studentId].result === result ? "" : result },
    }))
  }

  function setComment(studentId: string, comment: string) {
    setEvals((prev) => ({ ...prev, [studentId]: { ...prev[studentId], comment } }))
  }

  function handleSave() {
    const entries = Object.entries(evals).map(([studentId, s]) => ({
      studentId, result: s.result, comment: s.comment,
    }))
    setSaveMsg(null)
    startTransition(async () => {
      const res = await saveEvaluations(lessonData.id, entries)
      if (res.success) {
        setSaveMsg({ type: "ok", text: `Đã lưu ${res.count} đánh giá` })
        router.refresh()
      } else {
        setSaveMsg({ type: "err", text: res.error ?? "Lỗi không xác định" })
      }
    })
  }

  return (
    <div className="space-y-3">
      {/* Lesson header */}
      <div className="bg-card rounded-xl border border-border px-5 py-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-semibold text-foreground truncate">{lessonData.title}</h3>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5">
            <span className="text-xs text-muted-foreground">{lessonData.class.name}</span>
            <span className="text-muted-foreground/30">·</span>
            <span className="text-xs text-muted-foreground tabular-nums">{formatDate(lessonData.date)}</span>
            <span className="text-muted-foreground/30">·</span>
            <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${DOMAIN_STYLE[lessonData.domain]}`}>
              {DOMAIN_LABELS[lessonData.domain]}
            </span>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-2xl font-bold tabular-nums text-foreground">{evaluatedCount}<span className="text-base font-normal text-muted-foreground">/{students.length}</span></p>
          <p className="text-xs text-muted-foreground">đã đánh giá</p>
        </div>
      </div>

      {/* Save feedback */}
      {saveMsg && (
        <div className={cn("rounded-lg px-4 py-3 text-sm font-medium",
          saveMsg.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-destructive/10 text-destructive"
        )}>
          {saveMsg.type === "ok" ? "✓ " : "✗ "}{saveMsg.text}
        </div>
      )}

      {/* Student table */}
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-8">#</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">Học sinh</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-72">Kết quả đánh giá</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">Nhận xét</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {students.map((student, idx) => {
                const ev = evals[student.id] ?? { result: "", comment: "" }
                return (
                  <tr key={student.id} className={cn("transition-colors", ev.result ? "bg-muted/10" : "hover:bg-muted/20")}>
                    <td className="px-4 py-3.5 text-xs text-muted-foreground tabular-nums">{idx + 1}</td>
                    <td className="px-4 py-3.5 font-medium text-foreground whitespace-nowrap">{student.fullName}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex gap-1.5">
                        {(["ACHIEVED", "PROGRESSING", "NOT_YET"] as const).map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => toggleResult(student.id, r)}
                            className={cn(
                              "px-2.5 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap",
                              ev.result === r ? RESULT_BTN[r].active : RESULT_BTN[r].idle
                            )}
                          >
                            {EVAL_RESULT_LABELS[r]}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <input
                        type="text"
                        value={ev.comment}
                        onChange={(e) => setComment(student.id, e.target.value)}
                        placeholder="Nhận xét thêm..."
                        className="w-full min-w-[160px] bg-transparent text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-muted/20">
          <p className="text-sm text-muted-foreground">
            {evaluatedCount > 0 ? `${evaluatedCount} học sinh được đánh giá` : "Chọn kết quả cho từng học sinh"}
          </p>
          <Button onClick={handleSave} disabled={isPending || evaluatedCount === 0}>
            {isPending ? "Đang lưu..." : `Lưu ${evaluatedCount > 0 ? evaluatedCount + " " : ""}đánh giá`}
          </Button>
        </div>
      </div>
    </div>
  )
}
