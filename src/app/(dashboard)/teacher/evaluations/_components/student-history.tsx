"use client"

import { DOMAIN_LABELS, EVAL_RESULT_LABELS, formatDate } from "@/lib/utils"

const RESULT_STYLE: Record<string, string> = {
  ACHIEVED:    "bg-emerald-50 text-emerald-700",
  PROGRESSING: "bg-amber-50 text-amber-700",
  NOT_YET:     "bg-red-50 text-red-700",
}

const DOMAIN_STYLE: Record<string, string> = {
  NGON_NGU:  "bg-violet-50 text-violet-700",
  GIAC_QUAN: "bg-blue-50 text-blue-700",
  TOAN:      "bg-emerald-50 text-emerald-700",
  THUC_HANH: "bg-amber-50 text-amber-700",
  VAN_HOA:   "bg-rose-50 text-rose-700",
}

export interface StudentData {
  id: string
  fullName: string
  evaluations: Array<{
    id: string
    result: string
    comment: string | null
    lesson: {
      id: string
      title: string
      domain: string
      date: Date | string
      class: { name: string }
    }
  }>
}

export function StudentHistory({ studentData }: { studentData: StudentData }) {
  const { fullName, evaluations } = studentData

  const stats = {
    ACHIEVED:    evaluations.filter((e) => e.result === "ACHIEVED").length,
    PROGRESSING: evaluations.filter((e) => e.result === "PROGRESSING").length,
    NOT_YET:     evaluations.filter((e) => e.result === "NOT_YET").length,
  }

  return (
    <div className="space-y-3">
      {/* Summary card */}
      <div className="bg-card rounded-xl border border-border px-5 py-4 flex items-center justify-between gap-4">
        <div>
          <h3 className="font-semibold text-foreground">{fullName}</h3>
          <p className="text-sm text-muted-foreground mt-0.5">{evaluations.length} lần đánh giá</p>
        </div>
        <div className="flex gap-6">
          {(["ACHIEVED", "PROGRESSING", "NOT_YET"] as const).map((r) => (
            <div key={r} className="text-center">
              <p className={`text-xl font-bold tabular-nums ${
                r === "ACHIEVED" ? "text-emerald-600" : r === "PROGRESSING" ? "text-amber-600" : "text-red-600"
              }`}>{stats[r]}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{EVAL_RESULT_LABELS[r]}</p>
            </div>
          ))}
        </div>
      </div>

      {/* History table */}
      {evaluations.length === 0 ? (
        <div className="bg-card rounded-xl border border-border p-10 text-center">
          <p className="text-sm text-muted-foreground">Học sinh này chưa có đánh giá nào</p>
        </div>
      ) : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-28">Ngày</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">Bài học</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-44">Lĩnh vực</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-32">Kết quả</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">Nhận xét</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {evaluations.map((ev) => (
                  <tr key={ev.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                      {formatDate(ev.lesson.date)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{ev.lesson.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{ev.lesson.class.name}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex text-xs px-2 py-0.5 rounded-full font-medium ${DOMAIN_STYLE[ev.lesson.domain]}`}>
                        {DOMAIN_LABELS[ev.lesson.domain]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex text-xs px-2 py-0.5 rounded-full font-medium ${RESULT_STYLE[ev.result]}`}>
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
        </div>
      )}
    </div>
  )
}
