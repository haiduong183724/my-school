"use client"

import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { studentSchema, StudentFormData } from "@/lib/validations/student"
import { Dialog } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface Props {
  open: boolean
  onClose: () => void
  initialData?: Partial<StudentFormData> & { id?: string }
  onSubmit: (data: StudentFormData) => Promise<{ error?: any } | undefined>
}

export function StudentForm({ open, onClose, initialData, onSubmit }: Props) {
  const isEdit = !!initialData?.id

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    setError,
  } = useForm<StudentFormData>({
    resolver: zodResolver(studentSchema),
    defaultValues: { gender: "MALE" },
  })

  useEffect(() => {
    if (open) {
      reset(initialData ? {
        code: initialData.code ?? "",
        fullName: initialData.fullName ?? "",
        dateOfBirth: initialData.dateOfBirth ?? "",
        gender: (initialData.gender as "MALE" | "FEMALE") ?? "MALE",
        parentName: initialData.parentName ?? "",
        parentPhone: initialData.parentPhone ?? "",
        address: initialData.address ?? "",
        note: initialData.note ?? "",
      } : { gender: "MALE" })
    }
  }, [open, initialData, reset])

  async function onValid(data: StudentFormData) {
    const result = await onSubmit(data)
    if (!result) return
    if (result.error) {
      const errs = result.error as Record<string, string[]>
      Object.entries(errs).forEach(([key, msgs]) => {
        if (key !== "_form") {
          setError(key as keyof StudentFormData, { message: (msgs as string[])[0] })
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
      title={isEdit ? "Sửa thông tin học sinh" : "Thêm học sinh"}
    >
      <form onSubmit={handleSubmit(onValid)} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="code">Mã học sinh</Label>
            <Input {...register("code")} id="code" placeholder="STU001" />
            {errors.code && <p className="text-xs text-destructive">{errors.code.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gender">Giới tính *</Label>
            <select
              {...register("gender")}
              id="gender"
              className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="MALE">Nam</option>
              <option value="FEMALE">Nữ</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="fullName">Họ và tên *</Label>
          <Input {...register("fullName")} id="fullName" placeholder="Nguyễn Văn An" />
          {errors.fullName && <p className="text-xs text-destructive">{errors.fullName.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="dateOfBirth">Ngày sinh *</Label>
          <Input {...register("dateOfBirth")} id="dateOfBirth" type="date" />
          {errors.dateOfBirth && <p className="text-xs text-destructive">{errors.dateOfBirth.message}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="parentName">Tên phụ huynh *</Label>
            <Input {...register("parentName")} id="parentName" placeholder="Nguyễn Văn Bình" />
            {errors.parentName && <p className="text-xs text-destructive">{errors.parentName.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="parentPhone">SĐT phụ huynh *</Label>
            <Input {...register("parentPhone")} id="parentPhone" placeholder="0901234567" />
            {errors.parentPhone && <p className="text-xs text-destructive">{errors.parentPhone.message}</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="address">Địa chỉ</Label>
          <Input {...register("address")} id="address" placeholder="123 Đường ABC, Quận 1..." />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="note">Ghi chú</Label>
          <Input {...register("note")} id="note" placeholder="Dị ứng, ghi chú sức khỏe..." />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Đang lưu..." : isEdit ? "Cập nhật" : "Thêm học sinh"}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
