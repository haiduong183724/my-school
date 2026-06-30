"use client"

import { useState, useRef, useMemo, useTransition, useEffect } from "react"
import { useRouter } from "next/navigation"
import { X, Search, ChevronDown, Check } from "lucide-react"
import { submitEvaluations } from "../../actions"
import { DOMAIN_LABELS, EVAL_RESULT_LABELS, formatDate } from "@/lib/utils"
import { cn } from "@/lib/utils"

interface LessonOption {
  id: string
  title: string
  domain: string
  date: Date | string
  class: { id: string; name: string }
}

interface StudentOption {
  id: string
  fullName: string
  currentLessonId: string | null
}

interface StudentEval {
  result: string
  comment: string
}

interface Props {
  lessons: LessonOption[]
  allStudents: StudentOption[]
  initialLessonId?: string
  initialStudentId?: string
}

const DOMAIN_STYLE: Record<string, string> = {
  NGON_NGU:  "bg-violet-50 text-violet-700",
  GIAC_QUAN: "bg-blue-50 text-blue-700",
  TOAN:      "bg-emerald-50 text-emerald-700",
  THUC_HANH: "bg-amber-50 text-amber-700",
  VAN_HOA:   "bg-rose-50 text-rose-700",
}

const RESULT_BTN: Record<string, { active: string; idle: string }> = {
  ACHIEVED:    { active: "bg-emerald-600 text-white border-emerald-600", idle: "border-emerald-500 text-emerald-700 hover:bg-emerald-50" },
  PROGRESSING: { active: "bg-amber-500  text-white border-amber-500",   idle: "border-amber-400  text-amber-700  hover:bg-amber-50"  },
  NOT_YET:     { active: "bg-red-500    text-white border-red-500",     idle: "border-red-400    text-red-700    hover:bg-red-50"    },
}

export function EvaluationNewForm({ lessons, allStudents, initialLessonId, initialStudentId }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  // Lesson selection
  const [lessonId, setLessonId] = useState(initialLessonId ?? "")
  const selectedLesson = useMemo(() => lessons.find((l) => l.id === lessonId) ?? null, [lessons, lessonId])

  // Student CC chip input
  const [chips, setChips] = useState<StudentOption[]>(() => {
    if (initialStudentId) {
      const s = allStudents.find((s) => s.id === initialStudentId)
      return s ? [s] : []
    }
    return []
  })
  const [search, setSearch] = useState("")
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Eval state per student
  const [evals, setEvals] = useState<Record<string, StudentEval>>({})
  const [saveMsg, setSaveMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null)

  // Sync evals when chips change
  useEffect(() => {
    setEvals((prev) => {
      const next: Record<string, StudentEval> = {}
      for (const s of chips) {
        next[s.id] = prev[s.id] ?? { result: "", comment: "" }
      }
      return next
    })
  }, [chips])

  // Close dropdown on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current && !inputRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  const chipIds = useMemo(() => new Set(chips.map((c) => c.id)), [chips])

  const filteredStudents = useMemo(() => {
    const q = search.toLowerCase().trim()
    return allStudents
      .filter((s) => !chipIds.has(s.id) && (!q || s.fullName.toLowerCase().includes(q)))
      .slice(0, 8)
  }, [allStudents, chipIds, search])

  function addChip(student: StudentOption) {
    setChips((prev) => [...prev, student])
    setSearch("")
    setDropdownOpen(false)
    inputRef.current?.focus()
  }

  function removeChip(id: string) {
    setChips((prev) => prev.filter((c) => c.id !== id))
  }

  function toggleResult(studentId: string, result: string) {
    setEvals((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        result: prev[studentId]?.result === result ? "" : result,
      },
    }))
  }

  function setComment(studentId: string, comment: string) {
    setEvals((prev) => ({ ...prev, [studentId]: { ...prev[studentId], comment } }))
  }

  const evaluatedCount = Object.values(evals).filter((e) => e.result).length

  function handleSubmit() {
    if (!lessonId) return
    setSaveMsg(null)
    const entries = Object.entries(evals).map(([studentId, e]) => ({
      studentId, result: e.result, comment: e.comment,
    }))
    startTransition(async () => {
      const res = await submitEvaluations(lessonId, entries)
      if (res.success) {
        setSaveMsg({ type: "ok", text: `Đã lưu ${res.count} đánh giá. Bài học đã được xóa khỏi học sinh.` })
        // Clear chips that had their lesson cleared
        setChips((prev) => prev.filter((s) => s.currentLessonId !== lessonId))
      } else {
        setSaveMsg({ type: "err", text: res.error ?? "Lỗi không xác định" })
      }
    })
  }

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Lesson selector / display */}
      <div className="bg-card rounded-xl border border-border p-5">
        <label className="text-sm font-medium text-foreground block mb-2">Bài học</label>
        {selectedLesson ? (
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-semibold text-foreground">{selectedLesson.title}</p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5">
                <span className="text-xs text-muted-foreground">{selectedLesson.class.name}</span>
                <span className="text-muted-foreground/40">·</span>
                <span className="text-xs text-muted-foreground tabular-nums">{formatDate(selectedLesson.date)}</span>
                <span className="text-muted-foreground/40">·</span>
                <span className={cn("text-xs px-1.5 py-0.5 rounded-full font-medium", DOMAIN_STYLE[selectedLesson.domain])}>
                  {DOMAIN_LABELS[selectedLesson.domain]}
                </span>
              </div>
            </div>
            <button
              onClick={() => setLessonId("")}
              className="text-xs text-muted-foreground hover:text-foreground shrink-0 underline-offset-2 hover:underline"
            >
              Đổi bài học
            </button>
          </div>
        ) : (
          <select
            value={lessonId}
            onChange={(e) => setLessonId(e.target.value)}
            className="w-full max-w-sm h-9 rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="">-- Chọn bài học --</option>
            {lessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.class.name} · {l.title} · {formatDate(l.date)}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Student CC chip input */}
      <div className="bg-card rounded-xl border border-border p-5">
        <label className="text-sm font-medium text-foreground block mb-2">
          Học sinh
        </label>

        {/* CC-style input area */}
        <div className="relative">
          <div
            className={cn(
              "min-h-[42px] flex flex-wrap gap-1.5 items-center px-3 py-2 rounded-md border bg-transparent cursor-text transition-colors",
              dropdownOpen ? "border-ring ring-1 ring-ring" : "border-input"
            )}
            onClick={() => { inputRef.current?.focus(); setDropdownOpen(true) }}
          >
            {chips.map((chip) => (
              <span
                key={chip.id}
                className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs font-medium px-2 py-0.5 rounded"
              >
                {chip.fullName}
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); removeChip(chip.id) }}
                  className="text-primary/60 hover:text-primary ml-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setDropdownOpen(true) }}
              onFocus={() => setDropdownOpen(true)}
              placeholder={chips.length === 0 ? "Tìm và thêm học sinh..." : ""}
              className="flex-1 min-w-[120px] bg-transparent text-sm placeholder:text-muted-foreground/50 focus:outline-none"
            />
            <Search className="w-3.5 h-3.5 text-muted-foreground/40 shrink-0" />
          </div>

          {/* Dropdown */}
          {dropdownOpen && filteredStudents.length > 0 && (
            <div
              ref={dropdownRef}
              className="absolute top-full mt-1 left-0 right-0 z-10 bg-card border border-border rounded-lg shadow-lg overflow-hidden"
            >
              {filteredStudents.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onMouseDown={(e) => { e.preventDefault(); addChip(s) }}
                  className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-foreground hover:bg-muted/50 transition-colors text-left"
                >
                  <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold shrink-0">
                    {s.fullName[0]}
                  </div>
                  {s.fullName}
                  {s.currentLessonId === lessonId && (
                    <span className="ml-auto text-xs text-emerald-600 font-medium">Đang học bài này</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {chips.length > 0 && (
          <p className="text-xs text-muted-foreground mt-2">{chips.length} học sinh được chọn</p>
        )}
      </div>

      {/* Evaluation table */}
      {chips.length > 0 && lessonId && (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          {saveMsg && (
            <div className={cn("px-4 py-3 text-sm font-medium border-b border-border",
              saveMsg.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-destructive/10 text-destructive"
            )}>
              {saveMsg.type === "ok" ? "✓ " : "✗ "}{saveMsg.text}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-8">#</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">Học sinh</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-72">Kết quả</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">Nhận xét</th>
                  <th className="px-4 py-3 w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {chips.map((student, idx) => {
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
                      <td className="px-4 py-3.5">
                        <button
                          onClick={() => removeChip(student.id)}
                          className="text-muted-foreground/40 hover:text-muted-foreground transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-muted/20">
            <p className="text-sm text-muted-foreground">
              {evaluatedCount > 0 ? `${evaluatedCount}/${chips.length} học sinh được đánh giá` : "Chọn kết quả cho từng học sinh"}
            </p>
            <button
              onClick={handleSubmit}
              disabled={isPending || evaluatedCount === 0}
              className={cn(
                "inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-md transition-colors",
                "bg-primary text-primary-foreground hover:bg-primary/90",
                "disabled:opacity-50 disabled:cursor-not-allowed"
              )}
            >
              {isPending ? "Đang lưu..." : (
                <><Check className="w-3.5 h-3.5" /> Lưu {evaluatedCount > 0 ? `${evaluatedCount} ` : ""}đánh giá</>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Empty states */}
      {chips.length === 0 && (
        <div className="bg-card rounded-xl border border-border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">Thêm học sinh vào danh sách để bắt đầu nhận xét</p>
        </div>
      )}
      {chips.length > 0 && !lessonId && (
        <div className="bg-card rounded-xl border border-border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">Chọn bài học để bắt đầu nhận xét</p>
        </div>
      )}
    </div>
  )
}
