"use client"

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts"

interface Props {
  achieved: number
  progressing: number
  notYet: number
}

const SEGMENTS = [
  { key: "ACHIEVED",    label: "Đạt",             color: "#10b981", bar: "bg-emerald-500", text: "text-emerald-700" },
  { key: "PROGRESSING", label: "Đang tiến bộ",    color: "#f59e0b", bar: "bg-amber-500",   text: "text-amber-700"  },
  { key: "NOT_YET",     label: "Chưa đạt",        color: "#ef4444", bar: "bg-red-500",     text: "text-red-700"    },
]

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null
  const { label, value, total } = payload[0].payload
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2 text-sm shadow-sm">
      <p className="font-medium text-foreground">{label}</p>
      <p className="text-muted-foreground">{value} ({Math.round((value / total) * 100)}%)</p>
    </div>
  )
}

export function ResultDonutChart({ achieved, progressing, notYet }: Props) {
  const total = achieved + progressing + notYet
  const values = { ACHIEVED: achieved, PROGRESSING: progressing, NOT_YET: notYet }

  const data = SEGMENTS
    .map((s) => ({ ...s, value: values[s.key as keyof typeof values], total }))
    .filter((d) => d.value > 0)

  if (total === 0) {
    return (
      <div className="flex items-center justify-center h-40 text-sm text-muted-foreground">
        Chưa có đánh giá nào
      </div>
    )
  }

  return (
    <div className="flex items-center gap-8">
      {/* Donut */}
      <div className="relative shrink-0 w-40 h-40">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={46}
              outerRadius={68}
              paddingAngle={data.length > 1 ? 3 : 0}
              dataKey="value"
              startAngle={90}
              endAngle={-270}
              stroke="none"
            >
              {data.map((entry) => (
                <Cell key={entry.key} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        {/* Center label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
          <span className="text-2xl font-bold text-foreground tabular-nums">{total}</span>
          <span className="text-xs text-muted-foreground">đánh giá</span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex-1 space-y-3 min-w-0">
        {SEGMENTS.map(({ key, label, bar, text }) => {
          const value = values[key as keyof typeof values]
          const pct = Math.round((value / total) * 100)
          return (
            <div key={key}>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${bar}`} />
                  <span className="text-sm text-foreground">{label}</span>
                </div>
                <div className="flex items-center gap-2 tabular-nums">
                  <span className={`text-sm font-semibold ${text}`}>{value}</span>
                  <span className="text-xs text-muted-foreground w-8 text-right">{pct}%</span>
                </div>
              </div>
              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${bar}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
