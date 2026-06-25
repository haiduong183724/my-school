"use client"

import { useState, useMemo, useTransition, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Search, Plus, Pencil, Trash2, Users, GraduationCap, UserPlus, UserMinus } from "lucide-react"
import { cn, GRADE_LEVEL_LABELS } from "@/lib/utils"
import { classSchema, type ClassFormData } from "@/lib/validations/class"
import { createClass, updateClass, deleteClass, addStudentToClass, removeStudentFromClass, addTeacherToClass, removeTeacherFromClass } from "../actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog } from "@/components/ui/dialog"

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ClassItem {
  id: string
  name: string
  gradeLevel: string
  capacity: number
  academicYearId: string
  _count: { lessons: number }
  enrollments: Array<{ id: string; student: { id: string; fullName: string; code: string | null } }>
  teachers: Array<{ id: string; assignedRole: string; user: { id: string; name: string; email: string } }>
}

interface Props {
  classes: ClassItem[]
  allStudents: Array<{ id: string; fullName: string; code: string | null }>
  allTeachers: Array<{ id: string; name: string; email: string }>
  currentAcademicYearId: string
}

// ─── Constants ───────────────────────────────────────────────────────────────

const GRADE_STYLE: Record<string, string> = {
  NHA_TRE: "bg-blue-50 text-blue-700",
  MAU_GIAO_BE: "bg-emerald-50 text-emerald-700",
  MAU_GIAO_NHO: "bg-violet-50 text-violet-700",
  MAU_GIAO_LON: "bg-amber-50 text-amber-700",
}

const GRADE_SHORT: Record<string, string> = {
  NHA_TRE: "Nhà trẻ",
  MAU_GIAO_BE: "MG bé",
  MAU_GIAO_NHO: "MG nhỡ",
  MAU_GIAO_LON: "MG lớn",
}

const CLASS_ROLE_LABELS: Record<string, string> = {
  HEAD: "Chủ nhiệm",
  ASSISTANT: "Bộ môn",
}

const CLASS_ROLE_STYLE: Record<string, string> = {
  HEAD: "bg-primary/10 text-primary",
  ASSISTANT: "bg-muted text-muted-foreground",
}

const SELECT_CLS = "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"

// ─── Label component ─────────────────────────────────────────────────────────

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label className="block text-xs font-medium text-muted-foreground mb-1.5">{children}</label>
}

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null
  return <p className="mt-1 text-xs text-destructive">{msg}</p>
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function ClassTable({ classes, allStudents, allTeachers, currentAcademicYearId }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  // Modal state (just IDs — data derived from props)
  const [classModalOpen, setClassModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [studentsId, setStudentsId] = useState<string | null>(null)
  const [teachersId, setTeachersId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  // Filter state
  const [search, setSearch] = useState("")
  const [gradeFilter, setGradeFilter] = useState("")

  // Error messages
  const [formError, setFormError] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  // Students modal state
  const [addStudentId, setAddStudentId] = useState("")
  const [studentError, setStudentError] = useState<string | null>(null)

  // Teachers modal state
  const [addTeacherId, setAddTeacherId] = useState("")
  const [addTeacherRole, setAddTeacherRole] = useState<"HEAD" | "ASSISTANT">("ASSISTANT")
  const [teacherError, setTeacherError] = useState<string | null>(null)

  // ─── Derived data ─────────────────────────────────────────────────────────

  const editingClass = editingId ? classes.find(c => c.id === editingId) ?? null : null
  const studentsClass = studentsId ? classes.find(c => c.id === studentsId) ?? null : null
  const teachersClass = teachersId ? classes.find(c => c.id === teachersId) ?? null : null
  const deletingClass = deleteId ? classes.find(c => c.id === deleteId) ?? null : null

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return classes.filter(c =>
      (!q || c.name.toLowerCase().includes(q)) &&
      (!gradeFilter || c.gradeLevel === gradeFilter)
    )
  }, [classes, search, gradeFilter])

  const enrolledIds = useMemo(
    () => new Set(studentsClass?.enrollments.map(e => e.student.id) ?? []),
    [studentsClass]
  )
  const unenrolledStudents = useMemo(
    () => allStudents.filter(s => !enrolledIds.has(s.id)),
    [allStudents, enrolledIds]
  )

  const assignedUserIds = useMemo(
    () => new Set(teachersClass?.teachers.map(t => t.user.id) ?? []),
    [teachersClass]
  )
  const unassignedTeachers = useMemo(
    () => allTeachers.filter(t => !assignedUserIds.has(t.id)),
    [allTeachers, assignedUserIds]
  )

  // ─── Class form ───────────────────────────────────────────────────────────

  const form = useForm<ClassFormData>({
    resolver: zodResolver(classSchema),
    defaultValues: { name: "", gradeLevel: "MAU_GIAO_BE", capacity: "30" },
  })

  useEffect(() => {
    if (classModalOpen) {
      setFormError(null)
      form.reset(editingClass
        ? { name: editingClass.name, gradeLevel: editingClass.gradeLevel as any, capacity: String(editingClass.capacity) }
        : { name: "", gradeLevel: "MAU_GIAO_BE", capacity: "30" }
      )
    }
  }, [classModalOpen, editingId]) // eslint-disable-line

  function openCreate() { setEditingId(null); setClassModalOpen(true) }
  function openEdit(cls: ClassItem) { setEditingId(cls.id); setClassModalOpen(true) }
  function closeClassModal() { setClassModalOpen(false); setEditingId(null) }

  function onSubmit(data: ClassFormData) {
    setFormError(null)
    startTransition(async () => {
      const res = editingClass
        ? await updateClass(editingClass.id, data)
        : await createClass(currentAcademicYearId, data)
      if (res.error) {
        setFormError(res.error)
      } else {
        closeClassModal()
        router.refresh()
      }
    })
  }

  // ─── Delete ───────────────────────────────────────────────────────────────

  function handleDelete() {
    if (!deleteId) return
    setDeleteError(null)
    startTransition(async () => {
      const res = await deleteClass(deleteId)
      if (res.error) {
        setDeleteError(res.error)
      } else {
        setDeleteId(null)
        router.refresh()
      }
    })
  }

  // ─── Students modal ───────────────────────────────────────────────────────

  function openStudents(cls: ClassItem) { setStudentsId(cls.id); setAddStudentId(""); setStudentError(null) }

  function handleAddStudent() {
    if (!studentsId || !addStudentId) return
    setStudentError(null)
    startTransition(async () => {
      const res = await addStudentToClass(studentsId, addStudentId)
      if (res.error) { setStudentError(res.error) } else { setAddStudentId(""); router.refresh() }
    })
  }

  function handleRemoveStudent(enrollmentId: string) {
    setStudentError(null)
    startTransition(async () => {
      const res = await removeStudentFromClass(enrollmentId)
      if (res.error) setStudentError(res.error)
      else router.refresh()
    })
  }

  // ─── Teachers modal ───────────────────────────────────────────────────────

  function openTeachers(cls: ClassItem) { setTeachersId(cls.id); setAddTeacherId(""); setAddTeacherRole("ASSISTANT"); setTeacherError(null) }

  function handleAddTeacher() {
    if (!teachersId || !addTeacherId) return
    setTeacherError(null)
    startTransition(async () => {
      const res = await addTeacherToClass(teachersId, addTeacherId, addTeacherRole)
      if (res.error) { setTeacherError(res.error) } else { setAddTeacherId(""); router.refresh() }
    })
  }

  function handleRemoveTeacher(classTeacherId: string) {
    setTeacherError(null)
    startTransition(async () => {
      const res = await removeTeacherFromClass(classTeacherId)
      if (res.error) setTeacherError(res.error)
      else router.refresh()
    })
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <>
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Lớp học</h2>
          <p className="text-sm text-muted-foreground mt-0.5">{classes.length} lớp trong năm học hiện tại</p>
        </div>
        <Button onClick={openCreate} size="sm">
          <Plus className="w-4 h-4" />
          Thêm lớp
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-4">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Tìm tên lớp..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </div>
        <select
          value={gradeFilter}
          onChange={e => setGradeFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
        >
          <option value="">Tất cả độ tuổi</option>
          {Object.entries(GRADE_SHORT).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-muted-foreground">
              {classes.length === 0 ? "Chưa có lớp nào. Bắt đầu bằng cách thêm lớp mới." : "Không tìm thấy lớp phù hợp."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">Tên lớp</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-36">Độ tuổi</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide w-24">Học sinh</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">Giáo viên</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wide w-40">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map(cls => (
                  <>
                    <tr key={cls.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-foreground">{cls.name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{cls._count.lessons} bài học · sĩ số tối đa {cls.capacity}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={cn("inline-flex text-xs px-2 py-0.5 rounded-full font-medium", GRADE_STYLE[cls.gradeLevel])}>
                          {GRADE_SHORT[cls.gradeLevel]}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <button
                          onClick={() => openStudents(cls)}
                          className="flex items-center gap-1.5 text-foreground hover:text-primary transition-colors"
                        >
                          <Users className="w-3.5 h-3.5 text-muted-foreground" />
                          <span className="font-medium tabular-nums">{cls.enrollments.length}</span>
                          <span className="text-xs text-muted-foreground">/ {cls.capacity}</span>
                        </button>
                      </td>
                      <td className="px-4 py-3.5">
                        {cls.teachers.length === 0 ? (
                          <span className="text-xs text-muted-foreground/50">Chưa phân công</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {cls.teachers.map(t => (
                              <span key={t.id} className="inline-flex items-center gap-1 text-xs">
                                <span className={cn("px-1.5 py-0.5 rounded text-[11px] font-medium", CLASS_ROLE_STYLE[t.assignedRole])}>
                                  {CLASS_ROLE_LABELS[t.assignedRole]}
                                </span>
                                <span className="text-foreground">{t.user.name}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openTeachers(cls)}
                            title="Phân công giáo viên"
                            className="h-7 w-7 flex items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                          >
                            <GraduationCap className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => openEdit(cls)}
                            title="Chỉnh sửa"
                            className="h-7 w-7 flex items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => { setDeleteId(cls.id); setDeleteError(null) }}
                            title="Xóa"
                            className="h-7 w-7 flex items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Inline delete confirm */}
                    {deleteId === cls.id && (
                      <tr key={`${cls.id}-delete`} className="bg-destructive/5">
                        <td colSpan={5} className="px-4 py-3">
                          <div className="flex items-center justify-between gap-4">
                            <div>
                              <p className="text-sm font-medium text-destructive">
                                Xóa lớp &ldquo;{deletingClass?.name}&rdquo;?
                              </p>
                              {deletingClass && deletingClass._count.lessons > 0 && (
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  Sẽ xóa cả {deletingClass._count.lessons} bài học và toàn bộ đánh giá liên quan.
                                </p>
                              )}
                              {deleteError && <p className="text-xs text-destructive mt-0.5">{deleteError}</p>}
                            </div>
                            <div className="flex gap-2 shrink-0">
                              <Button variant="outline" size="sm" onClick={() => { setDeleteId(null); setDeleteError(null) }}>
                                Hủy
                              </Button>
                              <Button variant="destructive" size="sm" disabled={isPending} onClick={handleDelete}>
                                {isPending ? "Đang xóa..." : "Xóa"}
                              </Button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Class Form Modal ── */}
      <Dialog
        open={classModalOpen}
        onClose={closeClassModal}
        title={editingClass ? "Chỉnh sửa lớp" : "Thêm lớp mới"}
      >
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <FieldLabel>Tên lớp *</FieldLabel>
            <Input {...form.register("name")} placeholder="VD: Lớp Bướm" />
            <FieldError msg={form.formState.errors.name?.message} />
          </div>

          <div>
            <FieldLabel>Độ tuổi *</FieldLabel>
            <select {...form.register("gradeLevel")} className={SELECT_CLS}>
              {Object.entries(GRADE_LEVEL_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <FieldError msg={form.formState.errors.gradeLevel?.message} />
          </div>

          <div>
            <FieldLabel>Sĩ số tối đa</FieldLabel>
            <Input
              type="number"
              min="1"
              max="100"
              {...form.register("capacity")}
              placeholder="30"
            />
            <FieldError msg={form.formState.errors.capacity?.message} />
          </div>

          {formError && (
            <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">{formError}</p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={closeClassModal}>Hủy</Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Đang lưu..." : editingClass ? "Cập nhật" : "Thêm lớp"}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* ── Students Modal ── */}
      <Dialog
        open={!!studentsId}
        onClose={() => { setStudentsId(null); setStudentError(null) }}
        title={studentsClass ? `Học sinh – ${studentsClass.name}` : "Học sinh"}
        className="max-w-lg"
      >
        {studentsClass && (
          <div className="space-y-4">
            {/* Enrolled list */}
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2">
                Đang học ({studentsClass.enrollments.length}/{studentsClass.capacity})
              </p>
              {studentsClass.enrollments.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">Chưa có học sinh nào</p>
              ) : (
                <ul className="divide-y divide-border border border-border rounded-lg overflow-hidden">
                  {studentsClass.enrollments.map(({ id: enrollId, student }) => (
                    <li key={enrollId} className="flex items-center justify-between px-3 py-2.5 bg-card hover:bg-muted/20 transition-colors">
                      <div>
                        <span className="text-sm font-medium text-foreground">{student.fullName}</span>
                        {student.code && <span className="ml-2 text-xs text-muted-foreground">{student.code}</span>}
                      </div>
                      <button
                        onClick={() => handleRemoveStudent(enrollId)}
                        disabled={isPending}
                        className="p-1 text-muted-foreground hover:text-destructive transition-colors disabled:opacity-40"
                        title="Xóa khỏi lớp"
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Add student */}
            <div className="border-t border-border pt-4">
              <p className="text-xs font-medium text-muted-foreground mb-2">Thêm học sinh</p>
              <div className="flex gap-2">
                <select
                  value={addStudentId}
                  onChange={e => setAddStudentId(e.target.value)}
                  className={cn(SELECT_CLS, "flex-1")}
                >
                  <option value="">-- Chọn học sinh --</option>
                  {unenrolledStudents.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.fullName}{s.code ? ` (${s.code})` : ""}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  disabled={!addStudentId || isPending}
                  onClick={handleAddStudent}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Thêm
                </Button>
              </div>
              {unenrolledStudents.length === 0 && (
                <p className="text-xs text-muted-foreground mt-1.5">Tất cả học sinh đã trong lớp này.</p>
              )}
              {studentError && <p className="text-xs text-destructive mt-1.5">{studentError}</p>}
            </div>
          </div>
        )}
      </Dialog>

      {/* ── Teachers Modal ── */}
      <Dialog
        open={!!teachersId}
        onClose={() => { setTeachersId(null); setTeacherError(null) }}
        title={teachersClass ? `Giáo viên – ${teachersClass.name}` : "Giáo viên"}
        className="max-w-lg"
      >
        {teachersClass && (
          <div className="space-y-4">
            {/* Assigned list */}
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2">
                Đang phân công ({teachersClass.teachers.length})
              </p>
              {teachersClass.teachers.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">Chưa có giáo viên nào</p>
              ) : (
                <ul className="divide-y divide-border border border-border rounded-lg overflow-hidden">
                  {teachersClass.teachers.map(t => (
                    <li key={t.id} className="flex items-center justify-between px-3 py-2.5 bg-card hover:bg-muted/20 transition-colors">
                      <div className="flex items-center gap-2.5">
                        <span className={cn("text-[11px] px-1.5 py-0.5 rounded font-medium", CLASS_ROLE_STYLE[t.assignedRole])}>
                          {CLASS_ROLE_LABELS[t.assignedRole]}
                        </span>
                        <div>
                          <span className="text-sm font-medium text-foreground">{t.user.name}</span>
                          <span className="ml-1.5 text-xs text-muted-foreground">{t.user.email}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemoveTeacher(t.id)}
                        disabled={isPending}
                        className="p-1 text-muted-foreground hover:text-destructive transition-colors disabled:opacity-40"
                        title="Gỡ phân công"
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Add teacher */}
            <div className="border-t border-border pt-4">
              <p className="text-xs font-medium text-muted-foreground mb-2">Phân công giáo viên</p>
              <div className="flex gap-2">
                <select
                  value={addTeacherId}
                  onChange={e => setAddTeacherId(e.target.value)}
                  className={cn(SELECT_CLS, "flex-1")}
                >
                  <option value="">-- Chọn giáo viên --</option>
                  {unassignedTeachers.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                <select
                  value={addTeacherRole}
                  onChange={e => setAddTeacherRole(e.target.value as "HEAD" | "ASSISTANT")}
                  className="h-9 rounded-md border border-input bg-transparent px-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <option value="ASSISTANT">Bộ môn</option>
                  <option value="HEAD">Chủ nhiệm</option>
                </select>
                <Button
                  size="sm"
                  disabled={!addTeacherId || isPending}
                  onClick={handleAddTeacher}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Thêm
                </Button>
              </div>
              {unassignedTeachers.length === 0 && (
                <p className="text-xs text-muted-foreground mt-1.5">Tất cả giáo viên đã được phân công vào lớp này.</p>
              )}
              {teacherError && <p className="text-xs text-destructive mt-1.5">{teacherError}</p>}
            </div>
          </div>
        )}
      </Dialog>
    </>
  )
}
