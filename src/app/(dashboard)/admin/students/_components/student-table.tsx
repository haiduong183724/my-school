"use client"

import { useState, useMemo, useTransition, useRef } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Plus, Upload, Download, Search, Pencil, Trash2, X, Eye } from "lucide-react"
import type { Prisma } from "@prisma/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog } from "@/components/ui/dialog"
import { StudentForm } from "./student-form"
import { createStudent, updateStudent, deleteStudent, importStudents } from "../actions"
import { formatDate } from "@/lib/utils"
import type { StudentFormData } from "@/lib/validations/student"

export type StudentWithClass = Prisma.StudentGetPayload<{
  include: {
    enrollments: {
      include: { class: { select: { name: true } } }
    }
  }
}>

const PAGE_SIZE = 20

const CSV_TEMPLATE =
  "code,fullName,dateOfBirth,gender,parentName,parentPhone,address,note\r\n" +
  "STU001,Nguyễn Văn An,2020-05-15,MALE,Nguyễn Văn Bình,0901234567,,\r\n" +
  "STU002,Trần Thị Bình,2020-08-22,FEMALE,Trần Văn Cường,0912345678,,"

function exportCSV(students: StudentWithClass[]) {
  const header = "code,fullName,dateOfBirth,gender,parentName,parentPhone,address,note"
  const rows = students.map((s) =>
    [
      s.code ?? "",
      `"${s.fullName}"`,
      new Date(s.dateOfBirth).toISOString().split("T")[0],
      s.gender,
      `"${s.parentName}"`,
      s.parentPhone,
      `"${s.address ?? ""}"`,
      `"${s.note ?? ""}"`,
    ].join(",")
  )
  const blob = new Blob(["﻿" + [header, ...rows].join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = "danh-sach-hoc-sinh.csv"
  a.click()
  URL.revokeObjectURL(url)
}

function parseCSV(text: string): unknown[] {
  const lines = text.replace(/\r/g, "").trim().split("\n")
  if (lines.length < 2) return []
  const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""))
  return lines.slice(1)
    .filter((l) => l.trim())
    .map((line) => {
      const values = line.split(",").map((v) => v.trim().replace(/^"|"$/g, ""))
      return Object.fromEntries(headers.map((h, i) => [h, values[i] ?? ""]))
    })
}

interface Props {
  students: StudentWithClass[]
}

export function StudentTable({ students }: Props) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const fileRef = useRef<HTMLInputElement>(null)

  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)

  const [formOpen, setFormOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<StudentWithClass | null>(null)

  const [deleteTarget, setDeleteTarget] = useState<StudentWithClass | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const [importOpen, setImportOpen] = useState(false)
  const [importLoading, setImportLoading] = useState(false)
  const [importResult, setImportResult] = useState<{ success: number; failed: number } | null>(null)

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    if (!q) return students
    return students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        (s.code ?? "").toLowerCase().includes(q) ||
        s.parentName.toLowerCase().includes(q) ||
        s.parentPhone.includes(q)
    )
  }, [students, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function refresh() {
    startTransition(() => router.refresh())
  }

  function openAdd() {
    setEditTarget(null)
    setFormOpen(true)
  }

  function openEdit(s: StudentWithClass) {
    setEditTarget(s)
    setFormOpen(true)
  }

  async function handleFormSubmit(data: StudentFormData) {
    let result
    if (editTarget) {
      result = await updateStudent(editTarget.id, data)
    } else {
      result = await createStudent(data)
    }
    if (result?.success) {
      setFormOpen(false)
      setEditTarget(null)
      refresh()
    }
    return result
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleteLoading(true)
    await deleteStudent(deleteTarget.id)
    setDeleteLoading(false)
    setDeleteTarget(null)
    refresh()
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImportLoading(true)
    setImportResult(null)
    try {
      const text = await file.text()
      const rows = parseCSV(text)
      const result = await importStudents(rows)
      setImportResult(result)
      refresh()
    } finally {
      setImportLoading(false)
      e.target.value = ""
    }
  }

  function downloadTemplate() {
    const blob = new Blob(["﻿" + CSV_TEMPLATE], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "mau-danh-sach-hoc-sinh.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  const editInitialData = editTarget
    ? {
        id: editTarget.id,
        code: editTarget.code ?? "",
        fullName: editTarget.fullName,
        dateOfBirth: new Date(editTarget.dateOfBirth).toISOString().split("T")[0],
        gender: editTarget.gender as "MALE" | "FEMALE",
        parentName: editTarget.parentName,
        parentPhone: editTarget.parentPhone,
        address: editTarget.address ?? "",
        note: editTarget.note ?? "",
      }
    : undefined

  return (
    <>
      <div className="space-y-4 max-w-6xl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Học sinh</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {students.length} học sinh
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
              <Upload className="w-4 h-4" />
              Import
            </Button>
            <Button variant="outline" size="sm" onClick={() => exportCSV(students)}>
              <Download className="w-4 h-4" />
              Export
            </Button>
            <Button size="sm" onClick={openAdd}>
              <Plus className="w-4 h-4" />
              Thêm học sinh
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Tìm theo tên, mã, phụ huynh, SĐT..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="pl-9 pr-8"
          />
          {search && (
            <button
              onClick={() => { setSearch(""); setPage(1) }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-28">
                    Mã HS
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Họ và tên
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-28">
                    Ngày sinh
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-16">
                    GT
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Phụ huynh
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-32">
                    Lớp hiện tại
                  </th>
                  <th className="px-4 py-3 w-20" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paged.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-sm text-muted-foreground">
                      {search ? "Không tìm thấy học sinh nào phù hợp" : "Chưa có học sinh nào"}
                    </td>
                  </tr>
                ) : (
                  paged.map((s) => {
                    const currentClass = s.enrollments[0]?.class
                    return (
                      <tr key={s.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                          {s.code ?? "—"}
                        </td>
                        <td className="px-4 py-3">
                          <Link href={`/admin/students/${s.id}`} className="font-medium text-foreground hover:text-primary transition-colors">
                            {s.fullName}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground tabular-nums text-xs">
                          {formatDate(s.dateOfBirth)}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={s.gender === "MALE" ? "info" : "secondary"}
                            className="text-xs"
                          >
                            {s.gender === "MALE" ? "Nam" : "Nữ"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          <div className="text-sm">{s.parentName}</div>
                          <div className="text-xs tabular-nums">{s.parentPhone}</div>
                        </td>
                        <td className="px-4 py-3">
                          {currentClass ? (
                            <span className="inline-flex items-center text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                              {currentClass.name}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground/60">Chưa xếp lớp</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-0.5">
                            <Link
                              href={`/admin/students/${s.id}`}
                              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                              title="Xem hồ sơ"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Link>
                            <button
                              onClick={() => openEdit(s)}
                              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                              title="Sửa"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(s)}
                              className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                              title="Xóa"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border">
              <p className="text-sm text-muted-foreground">
                {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} /{" "}
                {filtered.length}
              </p>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page === 1}
                >
                  Trước
                </Button>
                <span className="px-2 text-sm text-muted-foreground">
                  {page}/{totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page === totalPages}
                >
                  Sau
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit form */}
      <StudentForm
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditTarget(null) }}
        initialData={editInitialData}
        onSubmit={handleFormSubmit}
      />

      {/* Delete confirmation */}
      <Dialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Xóa học sinh"
      >
        <p className="text-sm text-muted-foreground mb-1">
          Bạn có chắc muốn xóa học sinh{" "}
          <span className="font-semibold text-foreground">{deleteTarget?.fullName}</span>?
        </p>
        <p className="text-xs text-muted-foreground mb-5">
          Tất cả dữ liệu đánh giá liên quan cũng sẽ bị xóa vĩnh viễn.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>
            Hủy
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={deleteLoading}>
            {deleteLoading ? "Đang xóa..." : "Xóa"}
          </Button>
        </div>
      </Dialog>

      {/* Import dialog */}
      <Dialog
        open={importOpen}
        onClose={() => { setImportOpen(false); setImportResult(null) }}
        title="Import danh sách học sinh"
      >
        <div className="space-y-4">
          <div>
            <p className="text-sm text-muted-foreground mb-3">
              Tải file mẫu CSV, điền thông tin theo đúng format rồi upload lại.
            </p>
            <Button variant="outline" size="sm" onClick={downloadTemplate}>
              <Download className="w-4 h-4" />
              Tải file mẫu (.csv)
            </Button>
          </div>

          <div className="text-xs text-muted-foreground bg-muted/40 rounded-lg px-3 py-2 space-y-0.5">
            <p className="font-medium text-foreground mb-1">Quy tắc import:</p>
            <p>• <code className="font-mono">dateOfBirth</code>: định dạng YYYY-MM-DD (vd: 2020-05-15)</p>
            <p>• <code className="font-mono">gender</code>: MALE hoặc FEMALE</p>
            <p>• Nếu có <code className="font-mono">code</code>: cập nhật nếu đã tồn tại, thêm mới nếu chưa có</p>
            <p>• Nếu không có <code className="font-mono">code</code>: luôn thêm mới</p>
          </div>

          <div
            className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-primary/40 transition-colors"
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="w-7 h-7 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground mb-1">
              {importLoading ? "Đang xử lý..." : "Nhấn để chọn file CSV"}
            </p>
            <p className="text-xs text-muted-foreground/60">Chỉ nhận file .csv</p>
            <input
              ref={fileRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleFileChange}
              disabled={importLoading}
            />
          </div>

          {importResult && (
            <div className="rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm space-y-1">
              <p className="font-medium text-foreground">Kết quả import</p>
              <p className="text-green-600">✓ {importResult.success} học sinh thành công</p>
              {importResult.failed > 0 && (
                <p className="text-destructive">✗ {importResult.failed} dòng bị lỗi (sai format hoặc trùng)</p>
              )}
            </div>
          )}
        </div>
      </Dialog>
    </>
  )
}
