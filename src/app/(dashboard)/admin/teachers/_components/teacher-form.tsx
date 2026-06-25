"use client"

import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Eye, EyeOff } from "lucide-react"
import { useState } from "react"
import { teacherFormSchema, TeacherFormData } from "@/lib/validations/teacher"
import { Dialog } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface Props {
  open: boolean
  onClose: () => void
  initialData?: Partial<TeacherFormData> & { id?: string }
  onSubmit: (data: TeacherFormData) => Promise<{ error?: any } | undefined>
}

export function TeacherForm({ open, onClose, initialData, onSubmit }: Props) {
  const isEdit = !!initialData?.id
  const [showPw, setShowPw] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setError,
  } = useForm<TeacherFormData>({
    resolver: zodResolver(teacherFormSchema),
    defaultValues: { role: "TEACHER" },
  })

  useEffect(() => {
    if (open) {
      reset(
        isEdit
          ? {
              name: initialData?.name ?? "",
              email: initialData?.email ?? "",
              password: "",
              role: initialData?.role ?? "TEACHER",
            }
          : { role: "TEACHER", password: "" }
      )
      setShowPw(false)
    }
  }, [open, isEdit, initialData, reset])

  async function onValid(data: TeacherFormData) {
    const result = await onSubmit(data)
    if (!result) return
    if (result.error) {
      const errs = result.error as Record<string, string[]>
      Object.entries(errs).forEach(([key, msgs]) => {
        if (key !== "_form") {
          setError(key as keyof TeacherFormData, { message: (msgs as string[])[0] })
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
      title={isEdit ? "Sửa thông tin giáo viên" : "Thêm giáo viên"}
    >
      <form onSubmit={handleSubmit(onValid)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="name">Họ và tên *</Label>
          <Input {...register("name")} id="name" placeholder="Nguyễn Thị Lan" />
          {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email">Email *</Label>
          <Input {...register("email")} id="email" type="email" placeholder="giaovien@truong.edu.vn" />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">
            {isEdit ? "Mật khẩu mới" : "Mật khẩu *"}
          </Label>
          <div className="relative">
            <Input
              {...register("password")}
              id="password"
              type={showPw ? "text" : "password"}
              placeholder={isEdit ? "Để trống nếu không đổi" : "Tối thiểu 6 ký tự"}
              className="pr-9"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="role">Vai trò *</Label>
          <select
            {...register("role")}
            id="role"
            className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="TEACHER">Giáo viên</option>
            <option value="ADMIN">Quản trị viên</option>
          </select>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Đang lưu..." : isEdit ? "Cập nhật" : "Thêm giáo viên"}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
