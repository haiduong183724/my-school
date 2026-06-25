"use client"

import { useState, useMemo } from "react"
import { X } from "lucide-react"
import type { Prisma } from "@prisma/client"
import { formatDate, DOMAIN_LABELS, EVAL_RESULT_LABELS, GRADE_LEVEL_LABELS } from "@/lib/utils"
import { ResultDonutChart } from "./result-chart"

type Student = Prisma.StudentGetPayload<{
  include: {
    enrollments: {
      include: {
        class: {
          select: {
            id: true; name: true; gradeLevel: true
            academicYear: { select: { name: true; isCurrent: true } }
          }
        }
      }
    }
    evaluations: {
      include: {
        lesson: {
          select: { title: true; domain: true; date: true; class: { select: { name: true } } }
        }
      }
    }
  }
}>

const DOMAIN_STYLES: Record<string, string> = {
  NGON_NGU:  "bg-violet-50 text-violet-700 border-violet-100",
  GIAC_QUAN: "bg-blue-50 text-blue-700 border-blue-100",
  TOAN:      "bg-emerald-50 text-emerald-700 border-emerald-100",
  THUC_HANH: "bg-amber-50 text-amber-700 border-amber-100",
  VAN_HOA:   "bg-rose-50 text-rose-700 border-rose-100",
}

const RESULT_STYLES: Record<string, string> = {
  ACHIEVED:    "bg-emerald-50 text-emerald-700",
  PROGRESSING: "bg-amber-50 text-amber-700",
  NOT_YET:     "bg-red-50 text-red-700",
}

const DOMAINS = ["NGON_NGU", "GIAC_QUAN", "TOAN", "THUC_HANH", "VAN_HOA"] as const
const RESULTS = ["ACHIEVED", "PROGRESSING", "NOT_YET"] as const
const PAGE_SIZE = 20

function initials(name: string) {
  return name.split(" ").slice(-2).map((w) => w[0]).join("").toUpperCase()
}

export function StudentProfile({ student }: { student: Student }) {
  const [filterDomain, setFilterDomain] = useState("")
  const [page, setPage] = useState(1)

  const evals = student.evaluations

  const resultStats = useMemo(() => ({
    ACHIEVED:    evals.filter((e) => e.result === "ACHIEVED").length,
    PROGRESSING: evals.filter((e) => e.result === "PROGRESSING").length,
    NOT_YET:     evals.filter((e) => e.result === "NOT_YET").length,
  }), [evals])

  const domainStats = useMemo(() => {
    const map: Record<string, Record<string, number>> = {}
    for (const d of DOMAINS) {
      map[d] = { ACHIEVED: 0, PROGRESSING: 0, NOT_YET: 0 }
    }
    for (const ev of evals) {
      const d = ev.lesson.domain
      if (map[d]) map[d][ev.result] = (map[d][ev.result] ?? 0) + 1
    }
    return map
  }, [evals])

  const filtered = useMemo(() => {
    if (!filterDomain) return evals
    return evals.filter((e) => e.lesson.domain === filterDomain)
  }, [evals, filterDomain])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const currentEnrollment = student.enrollments.find((e) => e.class.academicYear.isCurrent)
  const currentClass = currentEnrollment?.class

  const SELECT = "h-9 rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"

  return (
    <div className="space-y-5">
      {/* ── Info card ── */}
      <div className="bg-card rounded-xl border border-border p-5 flex flex-col sm:flex-row sm:items-start gap-5">
        {/* Avatar */}
        <div className="w-14 h-14 rounded-full bg-primary/10 text-primary font-bold text-lg flex items-center justify-center shrink-0">
          {initials(student.fullName)}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h1 className="text-xl font-bold text-foreground">{student.fullName}</h1>
            {student.code && (
              <span className="font-mono text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                {student.code}
              </span>
            )}
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
              student.gender === "MALE" ? "bg-blue-50 text-blue-700" : "bg-pink-50 text-pink-700"
            }`}>
              {student.gender === "MALE" ? "Nam" : "Nữ"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1 text-sm text-muted-foreground mt-2">
            <div>
              <span className="text-xs uppercase tracking-wide text-muted-foreground/60 mr-1.5">Ngày sinh</span>
              {formatDate(student.dateOfBirth)}
            </div>
            <div>
              <span className="text-xs uppercase tracking-wide text-muted-foreground/60 mr-1.5">Lớp hiện tại</span>
              {currentClass ? (
                <span className="font-medium text-foreground">{currentClass.name}</span>
              ) : (
                <span className="text-muted-foreground/50">Chưa xếp lớp</span>
              )}
            </div>
            <div>
              <span className="text-xs uppercase tracking-wide text-muted-foreground/60 mr-1.5">Phụ huynh</span>
              {student.parentName}
            </div>
            <div>
              <span className="text-xs uppercase tracking-wide text-muted-foreground/60 mr-1.5">SĐT</span>
              {student.parentPhone}
            </div>
            {student.address && (
              <div className="sm:col-span-2">
                <span className="text-xs uppercase tracking-wide text-muted-foreground/60 mr-1.5">Địa chỉ</span>
                {student.address}
              </div>
            )}
            {student.note && (
              <div className="sm:col-span-2">
                <span className="text-xs uppercase tracking-wide text-muted-foreground/60 mr-1.5">Ghi chú</span>
                {student.note}
              </div>
            )}
          </div>

          {/* Class history */}
          {student.enrollments.length > 1 && (
            <div className="mt-3 pt-3 border-t border-border">
              <p className="text-xs text-muted-foreground/60 uppercase tracking-wide mb-1.5">Lịch sử lớp học</p>
              <div className="flex flex-wrap gap-1.5">
                {student.enrollments.map((en) => (
                  <span key={en.class.id} className={`text-xs px-2 py-0.5 rounded-full border font-medium ${
                    en.class.academicYear.isCurrent
                      ? "bg-primary/10 text-primary border-primary/20"
                      : "bg-muted text-muted-foreground border-border"
                  }`}>
                    {en.class.name} ({en.class.academicYear.name})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Result stats */}
        <div className="flex sm:flex-col gap-3 shrink-0">
          {RESULTS.map((r) => (
            <div key={r} className="text-center min-w-[60px]">
              <p className={`text-2xl font-bold tabular-nums ${
                r === "ACHIEVED" ? "text-emerald-600" : r === "PROGRESSING" ? "text-amber-600" : "text-red-600"
              }`}>{resultStats[r]}</p>
              <p className="text-xs text-muted-foreground">{EVAL_RESULT_LABELS[r]}</p>
            </div>
          ))}
          <div className="text-center min-w-[60px]">
            <p className="text-2xl font-bold tabular-nums text-foreground">{evals.length}</p>
            <p className="text-xs text-muted-foreground">Tổng cộng</p>
          </div>
        </div>
      </div>

      {/* ── Result chart ── */}
      <div className="bg-card rounded-xl border border-border p-5">
        <h2 className="text-sm font-semibold text-foreground mb-4">Kết quả đánh giá</h2>
        <ResultDonutChart
          achieved={resultStats.ACHIEVED}
          progressing={resultStats.PROGRESSING}
          notYet={resultStats.NOT_YET}
        />
      </div>

      {/* ── Domain breakdown ── */}
      {evals.length > 0 && (
        <div className="bg-card rounded-xl border border-border p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Thống kê theo lĩnh vực</h2>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {DOMAINS.map((domain) => {
              const stats = domainStats[domain]
              const total = stats.ACHIEVED + stats.PROGRESSING + stats.NOT_YET
              return (
                <div key={domain} className={`rounded-lg border p-3 ${DOMAIN_STYLES[domain]}`}>
                  <p className="text-xs font-semibold mb-2 leading-snug">{DOMAIN_LABELS[domain]}</p>
                  {total === 0 ? (
                    <p className="text-xs opacity-50">Chưa có</p>
                  ) : (
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span>Đạt</span>
                        <span className="font-bold tabular-nums">{stats.ACHIEVED}</span>
                      </div>
                      <div className="flex justify-between opacity-80">
                        <span>Tiến bộ</span>
                        <span className="font-bold tabular-nums">{stats.PROGRESSING}</span>
                      </div>
                      <div className="flex justify-between opacity-70">
                        <span>Chưa đạt</span>
                        <span className="font-bold tabular-nums">{stats.NOT_YET}</span>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── Evaluation history ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">
            Lịch sử đánh giá
            {filterDomain && ` · ${DOMAIN_LABELS[filterDomain]}`}
            <span className="ml-2 text-muted-foreground font-normal">({filtered.length})</span>
          </h2>
          <div className="flex items-center gap-2">
            <select
              value={filterDomain}
              onChange={(e) => { setFilterDomain(e.target.value); setPage(1) }}
              className={SELECT}
            >
              <option value="">Tất cả lĩnh vực</option>
              {DOMAINS.map((d) => (
                <option key={d} value={d}>{DOMAIN_LABELS[d]}</option>
              ))}
            </select>
            {filterDomain && (
              <button
                onClick={() => { setFilterDomain(""); setPage(1) }}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border overflow-hidden">
          {evals.length === 0 ? (
            <div className="py-16 text-center text-sm text-muted-foreground">
              Học sinh này chưa có đánh giá nào
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/40">
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-28">Ngày</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">Bài học</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-40">Lĩnh vực</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-28">Lớp</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-32">Kết quả</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">Nhận xét</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {paged.map((ev) => (
                      <tr key={ev.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                          {formatDate(ev.lesson.date)}
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground">{ev.lesson.title}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex text-xs px-2 py-0.5 rounded-full font-medium ${DOMAIN_STYLES[ev.lesson.domain]}`}>
                            {DOMAIN_LABELS[ev.lesson.domain]}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">{ev.lesson.class.name}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex text-xs px-2 py-0.5 rounded-full font-medium ${RESULT_STYLES[ev.result]}`}>
                            {EVAL_RESULT_LABELS[ev.result]}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">
                          {ev.comment ?? <span className="text-muted-foreground/30">—</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-border">
                  <p className="text-sm text-muted-foreground">
                    {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} / {filtered.length}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setPage((p) => p - 1)}
                      disabled={page === 1}
                      className="px-3 py-1.5 text-sm rounded-md border border-input hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      Trước
                    </button>
                    <span className="px-2 text-sm text-muted-foreground">{page}/{totalPages}</span>
                    <button
                      onClick={() => setPage((p) => p + 1)}
                      disabled={page === totalPages}
                      className="px-3 py-1.5 text-sm rounded-md border border-input hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      Sau
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
