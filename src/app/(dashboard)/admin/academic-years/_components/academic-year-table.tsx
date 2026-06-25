"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Plus, Pencil, Trash2, CheckCircle2, Circle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { academicYearSchema, AcademicYearFormData } from "@/lib/validations/academic-year"
import { createAcademicYear, updateAcademicYear, deleteAcademicYear, setCurrentAcademicYear } from "../actions"
import { formatDate } from "@/lib/utils"

type Year = {
  id: string
  name: string
  startDate: Date | string
  endDate: Date | string
  isCurrent: boolean
  _count: { classes: number }
}

export function AcademicYearTable({ years }: { years: Year[] }) {
  const router = useRouter()
  const [, startTransition] = useTransition()

  const [formOpen, setFormOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Year | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Year | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [settingCurrentId, setSettingCurrentId] = useState<string | null>(null)

  function refresh() { startTransition(() => router.refresh()) }

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, setError } =
    useForm<AcademicYearFormData>({ resolver: zodResolver(academicYearSchema) })

  function openCreate() {
    setEditTarget(null)
    reset({ name: "", startDate: "", endDate: "" })
    setFormOpen(true)
  }

  function openEdit(year: Year) {
    setEditTarget(year)
    reset({
      name: year.name,
      startDate: new Date(year.startDate).toISOString().split("T")[0],
      endDate: new Date(year.endDate).toISOString().split("T")[0],
    })
    setFormOpen(true)
  }

  async function onValid(data: AcademicYearFormData) {
    const result = editTarget
      ? await updateAcademicYear(editTarget.id, data)
      : await createAcademicYear(data)
    if (!result) return
    if (result.error) {
      const errs = result.error as Record<string, string[]>
      Object.entries(errs).forEach(([key, msgs]) => {
        if (key !== "_form") setError(key as keyof AcademicYearFormData, { message: (msgs as string[])[0] })
      })
    } else {
      setFormOpen(false)
      refresh()
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleteLoading(true)
    setDeleteError(null)
    const result = await deleteAcademicYear(deleteTarget.id)
    setDeleteLoading(false)
    if (result?.error) {
      setDeleteError(result.error)
    } else {
      setDeleteTarget(null)
      refresh()
    }
  }

  async function handleSetCurrent(id: string) {
    setSettingCurrentId(id)
    await setCurrentAcademicYear(id)
    setSettingCurrentId(null)
    refresh()
  }

  return (
    <>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Năm học</h2>
            <p className="text-sm text-muted-foreground mt-0.5">{years.length} năm học</p>
          </div>
          <Button size="sm" onClick={openCreate}>
            <Plus className="w-4 h-4" /> Thêm năm học
          </Button>
        </div>

        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">Năm học</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">Thời gian</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wide w-20">Số lớp</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-36">Trạng thái</th>
                <th className="px-4 py-3 w-40" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {years.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-sm text-muted-foreground">
                    Chưa có năm học nào. Bấm "Thêm năm học" để bắt đầu.
                  </td>
                </tr>
              ) : years.map((year) => (
                <tr key={year.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-foreground">{year.name}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">
                    {formatDate(year.startDate)} — {formatDate(year.endDate)}
                  </td>
                  <td className="px-4 py-3 text-center text-muted-foreground">
                    {year._count.classes}
                  </td>
                  <td className="px-4 py-3">
                    {year.isCurrent ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3 h-3" /> Hiện tại
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground/60">
                        <Circle className="w-3 h-3" /> Không hoạt động
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 justify-end">
                      {!year.isCurrent && (
                        <button
                          onClick={() => handleSetCurrent(year.id)}
                          disabled={settingCurrentId === year.id}
                          className="px-2.5 py-1 rounded-md text-xs font-medium text-primary border border-primary/30 hover:bg-primary/10 transition-colors disabled:opacity-50 whitespace-nowrap"
                        >
                          {settingCurrentId === year.id ? "Đang đặt..." : "Đặt hiện tại"}
                        </button>
                      )}
                      <button
                        onClick={() => openEdit(year)}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        title="Sửa"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => { setDeleteError(null); setDeleteTarget(year) }}
                        disabled={year.isCurrent}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                        title={year.isCurrent ? "Không thể xóa năm học hiện tại" : "Xóa"}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit modal */}
      <Dialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editTarget ? "Sửa năm học" : "Thêm năm học"}
        className="max-w-sm"
      >
        <form onSubmit={handleSubmit(onValid)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Tên năm học *</Label>
            <Input {...register("name")} id="name" placeholder="VD: 2026-2027" />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="startDate">Ngày bắt đầu *</Label>
              <Input {...register("startDate")} id="startDate" type="date" />
              {errors.startDate && <p className="text-xs text-destructive">{errors.startDate.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="endDate">Ngày kết thúc *</Label>
              <Input {...register("endDate")} id="endDate" type="date" />
              {errors.endDate && <p className="text-xs text-destructive">{errors.endDate.message}</p>}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Hủy</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Đang lưu..." : editTarget ? "Cập nhật" : "Thêm"}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Xóa năm học" className="max-w-sm">
        <p className="text-sm text-muted-foreground mb-1">
          Bạn có chắc muốn xóa năm học <span className="font-semibold text-foreground">"{deleteTarget?.name}"</span>?
        </p>
        {deleteTarget && deleteTarget._count.classes > 0 && (
          <p className="text-xs text-amber-600 mb-3">
            Năm học này có {deleteTarget._count.classes} lớp. Hãy xóa các lớp trước khi xóa năm học.
          </p>
        )}
        {deleteError && (
          <p className="text-xs text-destructive mb-3">{deleteError}</p>
        )}
        <div className="flex justify-end gap-2 mt-5">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>Hủy</Button>
          <Button variant="destructive" onClick={handleDelete} disabled={deleteLoading}>
            {deleteLoading ? "Đang xóa..." : "Xóa"}
          </Button>
        </div>
      </Dialog>
    </>
  )
}
