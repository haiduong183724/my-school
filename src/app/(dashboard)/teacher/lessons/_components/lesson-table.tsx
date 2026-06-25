"use client"

import { useState, useMemo, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Plus, Search, Pencil, Trash2, X, ClipboardList, Lock } from "lucide-react"
import type { Prisma } from "@prisma/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog } from "@/components/ui/dialog"
import { LessonForm } from "@/components/lessons/lesson-form"
import { createLessonAsTeacher, updateLessonAsTeacher, deleteLessonAsTeacher } from "../actions"
import { formatDate, DOMAIN_LABELS } from "@/lib/utils"
import type { LessonFormData } from "@/lib/validations/lesson"
import type { CatalogEntry } from "@/components/lessons/lesson-form"

export type LessonWithDetails = Prisma.LessonGetPayload<{
  include: {
    class: { select: { id: true; name: true } }
    teacher: { select: { id: true; name: true } }
    _count: { select: { evaluations: true } }
  }
}>

const DOMAIN_STYLES: Record<string, string> = {
  NGON_NGU:  "bg-violet-50 text-violet-700",
  GIAC_QUAN: "bg-blue-50 text-blue-700",
  TOAN:      "bg-emerald-50 text-emerald-700",
  THUC_HANH: "bg-amber-50 text-amber-700",
  VAN_HOA:   "bg-rose-50 text-rose-700",
}

const PAGE_SIZE = 20

interface Props {
  lessons: LessonWithDetails[]
  myClasses: Array<{ id: string; name: string }>
  currentUserId: string
  catalog?: CatalogEntry[]
}

export function TeacherLessonTable({ lessons, myClasses, currentUserId, catalog }: Props) {
  const router = useRouter()
  const [, startTransition] = useTransition()

  const [search, setSearch] = useState("")
  const [filterClass, setFilterClass] = useState("")
  const [filterDomain, setFilterDomain] = useState("")
  const [page, setPage] = useState(1)

  const [formOpen, setFormOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<LessonWithDetails | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<LessonWithDetails | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const filtered = useMemo(() => {
    return lessons.filter((l) => {
      const q = search.toLowerCase().trim()
      if (q && !l.title.toLowerCase().includes(q)) return false
      if (filterClass && l.class.id !== filterClass) return false
      if (filterDomain && l.domain !== filterDomain) return false
      return true
    })
  }, [lessons, search, filterClass, filterDomain])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function refresh() { startTransition(() => router.refresh()) }
  function resetPage() { setPage(1) }

  async function handleFormSubmit(data: LessonFormData) {
    const result = editTarget
      ? await updateLessonAsTeacher(editTarget.id, data)
      : await createLessonAsTeacher(data)
    if (result?.success) { setFormOpen(false); setEditTarget(null); refresh() }
    return result
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleteLoading(true)
    await deleteLessonAsTeacher(deleteTarget.id)
    setDeleteLoading(false)
    setDeleteTarget(null)
    refresh()
  }

  const editInitialData = editTarget ? {
    id: editTarget.id,
    title: editTarget.title,
    domain: editTarget.domain as LessonFormData["domain"],
    classId: editTarget.class.id,
    teacherId: editTarget.teacher.id,
    date: new Date(editTarget.date).toISOString().split("T")[0],
    objectives: editTarget.objectives ?? "",
    description: editTarget.description ?? "",
  } : undefined

  const SELECT = "h-9 rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"

  return (
    <>
      <div className="space-y-4 max-w-6xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Bài học</h2>
            <p className="text-sm text-muted-foreground mt-0.5">{lessons.length} bài học trong các lớp của bạn</p>
          </div>
          <Button size="sm" onClick={() => { setEditTarget(null); setFormOpen(true) }}>
            <Plus className="w-4 h-4" /> Thêm bài học
          </Button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Tìm tên bài học..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); resetPage() }}
              className="pl-9 pr-8 w-56"
            />
            {search && (
              <button onClick={() => { setSearch(""); resetPage() }} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <select value={filterClass} onChange={(e) => { setFilterClass(e.target.value); resetPage() }} className={SELECT}>
            <option value="">Tất cả lớp</option>
            {myClasses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={filterDomain} onChange={(e) => { setFilterDomain(e.target.value); resetPage() }} className={SELECT}>
            <option value="">Tất cả lĩnh vực</option>
            {Object.entries(DOMAIN_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          {(search || filterClass || filterDomain) && (
            <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setFilterClass(""); setFilterDomain(""); resetPage() }}>
              <X className="w-3.5 h-3.5" /> Xóa bộ lọc
            </Button>
          )}
        </div>

        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">Bài học</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-40">Lĩnh vực</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-28">Lớp</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-28">Ngày dạy</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wide w-20">Đánh giá</th>
                  <th className="px-4 py-3 w-20" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paged.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-sm text-muted-foreground">
                      {search || filterClass || filterDomain ? "Không tìm thấy bài học nào phù hợp" : "Chưa có bài học nào. Bấm \"Thêm bài học\" để bắt đầu."}
                    </td>
                  </tr>
                ) : paged.map((l) => {
                  const isOwner = l.teacher.id === currentUserId
                  return (
                    <tr key={l.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{l.title}</p>
                        {l.objectives && (
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{l.objectives}</p>
                        )}
                        {!isOwner && (
                          <p className="text-xs text-muted-foreground/60 mt-0.5">bởi {l.teacher.name}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center text-xs px-2 py-0.5 rounded-full font-medium ${DOMAIN_STYLES[l.domain]}`}>
                          {DOMAIN_LABELS[l.domain]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-sm">{l.class.name}</td>
                      <td className="px-4 py-3 text-muted-foreground text-xs tabular-nums">{formatDate(l.date)}</td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                          <ClipboardList className="w-3.5 h-3.5" />
                          {l._count.evaluations}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {isOwner ? (
                          <div className="flex items-center gap-0.5">
                            <button onClick={() => { setEditTarget(l); setFormOpen(true) }} className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors" title="Sửa">
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => setDeleteTarget(l)} className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors" title="Xóa">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-muted-foreground/30 mx-auto" />
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border">
              <p className="text-sm text-muted-foreground">
                {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} / {filtered.length}
              </p>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" onClick={() => setPage(p => p - 1)} disabled={page === 1}>Trước</Button>
                <span className="px-2 text-sm text-muted-foreground">{page}/{totalPages}</span>
                <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page === totalPages}>Sau</Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <LessonForm
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditTarget(null) }}
        initialData={editInitialData}
        onSubmit={handleFormSubmit}
        classes={myClasses}
        fixedTeacherId={currentUserId}
        catalog={catalog}
      />

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Xóa bài học">
        <p className="text-sm text-muted-foreground mb-1">
          Bạn có chắc muốn xóa bài học <span className="font-semibold text-foreground">"{deleteTarget?.title}"</span>?
        </p>
        <p className="text-xs text-muted-foreground mb-5">Tất cả đánh giá trong bài học này cũng sẽ bị xóa.</p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>Hủy</Button>
          <Button variant="destructive" onClick={handleDelete} disabled={deleteLoading}>
            {deleteLoading ? "Đang xóa..." : "Xóa"}
          </Button>
        </div>
      </Dialog>
    </>
  )
}
