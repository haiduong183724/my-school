"use server"

import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/db"
import { studentSchema, StudentFormData } from "@/lib/validations/student"

function toDbData(data: StudentFormData) {
  return {
    code: data.code?.trim() || null,
    fullName: data.fullName.trim(),
    dateOfBirth: new Date(data.dateOfBirth),
    gender: data.gender as "MALE" | "FEMALE",
    parentName: data.parentName.trim(),
    parentPhone: data.parentPhone.trim(),
    address: data.address?.trim() || null,
    note: data.note?.trim() || null,
  }
}

export async function createStudent(raw: unknown) {
  const parsed = studentSchema.safeParse(raw)
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors }

  try {
    const student = await prisma.student.create({ data: toDbData(parsed.data) })
    revalidatePath("/admin/students")
    return { success: true, student }
  } catch (e: any) {
    if (e.code === "P2002") return { error: { code: ["Mã học sinh đã tồn tại"] } }
    return { error: { _form: ["Lỗi hệ thống, thử lại sau"] } }
  }
}

export async function updateStudent(id: string, raw: unknown) {
  const parsed = studentSchema.safeParse(raw)
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors }

  try {
    const student = await prisma.student.update({ where: { id }, data: toDbData(parsed.data) })
    revalidatePath("/admin/students")
    return { success: true, student }
  } catch (e: any) {
    if (e.code === "P2002") return { error: { code: ["Mã học sinh đã tồn tại"] } }
    return { error: { _form: ["Lỗi hệ thống, thử lại sau"] } }
  }
}

export async function deleteStudent(id: string) {
  try {
    await prisma.student.delete({ where: { id } })
    revalidatePath("/admin/students")
    return { success: true }
  } catch {
    return { error: "Không thể xóa (học sinh có dữ liệu đánh giá liên quan)" }
  }
}

export async function importStudents(rows: unknown[]) {
  let success = 0
  let failed = 0

  for (const row of rows) {
    const parsed = studentSchema.safeParse(row)
    if (!parsed.success) { failed++; continue }

    try {
      const data = toDbData(parsed.data)
      if (data.code) {
        await prisma.student.upsert({
          where: { code: data.code },
          update: data,
          create: data,
        })
      } else {
        await prisma.student.create({ data })
      }
      success++
    } catch { failed++ }
  }

  revalidatePath("/admin/students")
  return { success, failed }
}
