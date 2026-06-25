"use client"

import { useState, useMemo, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Plus, Download, Search, Pencil, Trash2, X, ShieldCheck, GraduationCap } from "lucide-react"
import type { Prisma } from "@prisma/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog } from "@/components/ui/dialog"
import { TeacherForm } from "./teacher-form"
import { createTeacher, updateTeacher, deleteTeacher } from "../actions"
import type { TeacherFormData } from "@/lib/validations/teacher"

export type TeacherWithClasses = Prisma.UserGetPayload<{
  include: {
    classTeachers: {
      include: { class: { select: { name: true; gradeLevel: true } } }
    }
  }
}>

const PAGE_SIZE = 20

function exportCSV(teachers: TeacherWithClasses[]) {
  const header = "name,email,role,classes"
  const rows = teachers.map((t) =>
    [
      `"${t.name}"`,
      t.email,
      t.role,
      `"${t.classTeachers.map((ct) => ct.class.name).join("; ")}"`,
    ].join(",")
  )
  const blob = new Blob(["﻿" + [header, ...rows].join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = "danh-sach-giao-vien.csv"
  a.click()
  URL.revokeObjectURL(url)
}

function getInitials(name: string) {
  return name
    .split(" ")
    .slice(-2)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
}

interface Props {
  teachers: TeacherWithClasses[]
  currentUserId: string
}

export function TeacherTable({ teachers, currentUserId }: Props) {
  const router = useRouter()
  const [, startTransition] = useTransition()

  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)

  const [formOpen, setFormOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<TeacherWithClasses | null>(null)

  const [deleteTarget, setDeleteTarget] = useState<TeacherWithClasses | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState("")

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    if (!q) return teachers
    return teachers.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q)
    )
  }, [teachers, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function refresh() {
    startTransition(() => router.refresh())
  }

  function openAdd() {
    setEditTarget(null)
    setFormOpen(true)
  }

  function openEdit(t: TeacherWithClasses) {
    setEditTarget(t)
    setFormOpen(true)
  }

  async function handleFormSubmit(data: TeacherFormData) {
    let result
    if (editTarget) {
      result = await updateTeacher(editTarget.id, data)
    } else {
      result = await createTeacher(data)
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
    setDeleteError("")
    const result = await deleteTeacher(deleteTarget.id)
    setDeleteLoading(false)
    if (result.success) {
      setDeleteTarget(null)
      refresh()
    } else {
      setDeleteError(result.error ?? "Lỗi không xác định")
    }
  }

  const editInitialData = editTarget
    ? {
        id: editTarget.id,
        name: editTarget.name,
        email: editTarget.email,
        role: editTarget.role as "ADMIN" | "TEACHER",
      }
    : undefined

  return (
    <>
      <div className="space-y-4 max-w-5xl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Giáo viên</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {teachers.length} tài khoản
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => exportCSV(teachers)}>
              <Download className="w-4 h-4" />
              Export
            </Button>
            <Button size="sm" onClick={openAdd}>
              <Plus className="w-4 h-4" />
              Thêm giáo viên
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Tìm theo tên hoặc email..."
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
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Giáo viên
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-32">
                    Vai trò
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Lớp phụ trách (năm hiện tại)
                  </th>
                  <th className="px-4 py-3 w-20" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paged.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-12 text-center text-sm text-muted-foreground">
                      {search ? "Không tìm thấy giáo viên nào phù hợp" : "Chưa có giáo viên nào"}
                    </td>
                  </tr>
                ) : (
                  paged.map((t) => (
                    <tr key={t.id} className="hover:bg-muted/20 transition-colors">
                      {/* Avatar + name + email */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                            {getInitials(t.name)}
                          </div>
                          <div>
                            <div className="font-medium text-foreground">
                              {t.name}
                              {t.id === currentUserId && (
                                <span className="ml-1.5 text-xs text-muted-foreground font-normal">(bạn)</span>
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground">{t.email}</div>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="px-4 py-3">
                        {t.role === "ADMIN" ? (
                          <Badge variant="warning" className="gap-1 text-xs">
                            <ShieldCheck className="w-3 h-3" />
                            Admin
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="gap-1 text-xs">
                            <GraduationCap className="w-3 h-3" />
                            Giáo viên
                          </Badge>
                        )}
                      </td>

                      {/* Classes */}
                      <td className="px-4 py-3">
                        {t.classTeachers.length === 0 ? (
                          <span className="text-xs text-muted-foreground/60">Chưa phân công</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {t.classTeachers.map((ct) => (
                              <span
                                key={ct.class.name}
                                className="inline-flex items-center text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium"
                              >
                                {ct.class.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-0.5">
                          <button
                            onClick={() => openEdit(t)}
                            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                            title="Sửa"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => { setDeleteError(""); setDeleteTarget(t) }}
                            disabled={t.id === currentUserId}
                            className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-30 disabled:pointer-events-none"
                            title={t.id === currentUserId ? "Không thể xóa tài khoản của mình" : "Xóa"}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border">
              <p className="text-sm text-muted-foreground">
                {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} /{" "}
                {filtered.length}
              </p>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" onClick={() => setPage((p) => p - 1)} disabled={page === 1}>
                  Trước
                </Button>
                <span className="px-2 text-sm text-muted-foreground">{page}/{totalPages}</span>
                <Button variant="outline" size="sm" onClick={() => setPage((p) => p + 1)} disabled={page === totalPages}>
                  Sau
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit form */}
      <TeacherForm
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditTarget(null) }}
        initialData={editInitialData}
        onSubmit={handleFormSubmit}
      />

      {/* Delete confirmation */}
      <Dialog
        open={!!deleteTarget}
        onClose={() => { setDeleteTarget(null); setDeleteError("") }}
        title="Xóa tài khoản"
      >
        <p className="text-sm text-muted-foreground mb-1">
          Bạn có chắc muốn xóa tài khoản{" "}
          <span className="font-semibold text-foreground">{deleteTarget?.name}</span>?
        </p>
        <p className="text-xs text-muted-foreground mb-4">
          Tài khoản sẽ bị xóa vĩnh viễn. Nếu giáo viên có bài học hoặc đánh giá, thao tác này sẽ thất bại.
        </p>
        {deleteError && (
          <p className="text-xs text-destructive bg-destructive/10 rounded-lg px-3 py-2 mb-4">
            {deleteError}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => { setDeleteTarget(null); setDeleteError("") }}>
            Hủy
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={deleteLoading}>
            {deleteLoading ? "Đang xóa..." : "Xóa"}
          </Button>
        </div>
      </Dialog>
    </>
  )
}
