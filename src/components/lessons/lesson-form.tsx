"use client"

import { useEffect, useState, useMemo } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { X, BookOpen } from "lucide-react"
import { lessonSchema, LessonFormData } from "@/lib/validations/lesson"
import { Dialog } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { DOMAIN_LABELS } from "@/lib/utils"

const SELECT_CLASS = "w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"

const CATALOG_DOMAIN_STYLES: Record<string, string> = {
  NGON_NGU:  "bg-violet-50 text-violet-700",
  GIAC_QUAN: "bg-blue-50 text-blue-700",
  TOAN:      "bg-emerald-50 text-emerald-700",
  THUC_HANH: "bg-amber-50 text-amber-700",
  VAN_HOA:   "bg-rose-50 text-rose-700",
}

export type CatalogEntry = {
  id: string
  domain: string
  lessonNum: number
  title: string
  description: string | null
}

interface Props {
  open: boolean
  onClose: () => void
  initialData?: Partial<LessonFormData> & { id?: string }
  onSubmit: (data: LessonFormData) => Promise<{ error?: any } | undefined>
  classes: Array<{ id: string; name: string }>
  // admin: pass teachers list; teacher: pass fixedTeacherId
  teachers?: Array<{ id: string; name: string }>
  fixedTeacherId?: string
  catalog?: CatalogEntry[]
}

export function LessonForm({
  open, onClose, initialData, onSubmit,
  classes, teachers, fixedTeacherId, catalog,
}: Props) {
  const isEdit = !!initialData?.id

  const [catalogSearch, setCatalogSearch] = useState("")

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setError,
    setValue,
  } = useForm<LessonFormData>({ resolver: zodResolver(lessonSchema) })

  useEffect(() => {
    if (open) {
      setCatalogSearch("")
      reset({
        title: initialData?.title ?? "",
        domain: initialData?.domain ?? "NGON_NGU",
        classId: initialData?.classId ?? "",
        teacherId: initialData?.teacherId ?? fixedTeacherId ?? "",
        date: initialData?.date ?? "",
        objectives: initialData?.objectives ?? "",
        description: initialData?.description ?? "",
      })
    }
  }, [open, initialData, fixedTeacherId, reset])

  const filteredCatalog = useMemo(() => {
    if (!catalog || !catalogSearch.trim()) return []
    const q = catalogSearch.toLowerCase()
    return catalog.filter((c) =>
      c.title.toLowerCase().includes(q) ||
      (DOMAIN_LABELS[c.domain] ?? "").toLowerCase().includes(q)
    ).slice(0, 8)
  }, [catalog, catalogSearch])

  function selectCatalogEntry(entry: CatalogEntry) {
    setValue("title", entry.title)
    setValue("domain", entry.domain as LessonFormData["domain"])
    setValue("description", entry.description ?? "")
    setCatalogSearch("")
  }

  async function onValid(data: LessonFormData) {
    const result = await onSubmit(data)
    if (!result) return
    if (result.error) {
      const errs = result.error as Record<string, string[]>
      Object.entries(errs).forEach(([key, msgs]) => {
        if (key !== "_form") {
          setError(key as keyof LessonFormData, { message: (msgs as string[])[0] })
        }
      })
    } else {
      onClose()
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? "Sửa bài học" : "Thêm bài học"}
      className="max-w-lg"
    >
      <form onSubmit={handleSubmit(onValid)} className="space-y-4">

        {/* Catalog picker — only shown when catalog is provided */}
        {catalog && catalog.length > 0 && !isEdit && (
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-muted-foreground" />
              Chọn từ thư viện Montessori
            </Label>
            <div className="relative">
              <Input
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Tìm bài học (VD: nhận biết màu sắc, ngôn ngữ...)"
              />
              {catalogSearch && (
                <button
                  type="button"
                  onClick={() => setCatalogSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {filteredCatalog.length > 0 && (
              <div className="border border-border rounded-md overflow-hidden max-h-40 overflow-y-auto bg-card">
                {filteredCatalog.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => selectCatalogEntry(entry)}
                    className="w-full text-left px-3 py-2 hover:bg-muted/50 transition-colors border-b border-border/50 last:border-0 flex items-center gap-2"
                  >
                    <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium shrink-0 ${CATALOG_DOMAIN_STYLES[entry.domain]}`}>
                      {DOMAIN_LABELS[entry.domain]}
                    </span>
                    <span className="text-sm text-foreground truncate">{entry.title}</span>
                  </button>
                ))}
              </div>
            )}
            {catalogSearch.trim() && filteredCatalog.length === 0 && (
              <p className="text-xs text-muted-foreground">Không tìm thấy bài học phù hợp</p>
            )}
            <div className="border-t border-border/50 pt-1" />
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="title">Tên bài học *</Label>
          <Input {...register("title")} id="title" placeholder="VD: Bé tìm hiểu về con vật" />
          {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="domain">Lĩnh vực *</Label>
            <select {...register("domain")} id="domain" className={SELECT_CLASS}>
              {Object.entries(DOMAIN_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
            {errors.domain && <p className="text-xs text-destructive">{errors.domain.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="date">Ngày dạy *</Label>
            <Input {...register("date")} id="date" type="date" />
            {errors.date && <p className="text-xs text-destructive">{errors.date.message}</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="classId">Lớp *</Label>
          <select {...register("classId")} id="classId" className={SELECT_CLASS}>
            <option value="">-- Chọn lớp --</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          {errors.classId && <p className="text-xs text-destructive">{errors.classId.message}</p>}
        </div>

        {teachers && (
          <div className="space-y-1.5">
            <Label htmlFor="teacherId">Giáo viên *</Label>
            <select {...register("teacherId")} id="teacherId" className={SELECT_CLASS}>
              <option value="">-- Chọn giáo viên --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            {errors.teacherId && <p className="text-xs text-destructive">{errors.teacherId.message}</p>}
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="objectives">Mục tiêu</Label>
          <Textarea
            {...register("objectives")}
            id="objectives"
            placeholder="Trẻ nhận biết được tên, đặc điểm..."
            rows={2}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="description">Mô tả hoạt động</Label>
          <Textarea
            {...register("description")}
            id="description"
            placeholder="Giáo viên tổ chức các hoạt động..."
            rows={3}
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="outline" onClick={onClose}>Hủy</Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Đang lưu..." : isEdit ? "Cập nhật" : "Thêm bài học"}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
