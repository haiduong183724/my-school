"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { classSchema } from "@/lib/validations/class"

const REVALIDATE = "/admin/classes"

async function requireAdmin() {
  const session = await auth()
  if (session?.user.role !== "ADMIN") return null
  return session
}

export async function createClass(academicYearId: string, raw: unknown) {
  if (!await requireAdmin()) return { error: "Không có quyền" }

  const parsed = classSchema.safeParse(raw)
  if (!parsed.success) return { error: parsed.error.errors[0].message }

  const { name, gradeLevel, capacity } = parsed.data
  const cap = parseInt(capacity || "30") || 30

  try {
    await prisma.class.create({
      data: { name: name.trim(), gradeLevel: gradeLevel as any, capacity: cap, academicYearId },
    })
    revalidatePath(REVALIDATE)
    return { success: true }
  } catch (e: any) {
    if (e.code === "P2002") return { error: "Tên lớp đã tồn tại trong năm học này" }
    return { error: "Lỗi hệ thống" }
  }
}

export async function updateClass(id: string, raw: unknown) {
  if (!await requireAdmin()) return { error: "Không có quyền" }

  const parsed = classSchema.safeParse(raw)
  if (!parsed.success) return { error: parsed.error.errors[0].message }

  const { name, gradeLevel, capacity } = parsed.data
  const cap = parseInt(capacity || "30") || 30

  try {
    await prisma.class.update({
      where: { id },
      data: { name: name.trim(), gradeLevel: gradeLevel as any, capacity: cap },
    })
    revalidatePath(REVALIDATE)
    return { success: true }
  } catch (e: any) {
    if (e.code === "P2002") return { error: "Tên lớp đã tồn tại trong năm học này" }
    return { error: "Lỗi hệ thống" }
  }
}

export async function deleteClass(id: string) {
  if (!await requireAdmin()) return { error: "Không có quyền" }

  try {
    await prisma.class.delete({ where: { id } })
    revalidatePath(REVALIDATE)
    return { success: true }
  } catch {
    return { error: "Lỗi hệ thống" }
  }
}

export async function addStudentToClass(classId: string, studentId: string) {
  if (!await requireAdmin()) return { error: "Không có quyền" }

  try {
    await prisma.classEnrollment.create({ data: { classId, studentId } })
    revalidatePath(REVALIDATE)
    return { success: true }
  } catch (e: any) {
    if (e.code === "P2002") return { error: "Học sinh đã trong lớp này" }
    return { error: "Lỗi hệ thống" }
  }
}

export async function removeStudentFromClass(enrollmentId: string) {
  if (!await requireAdmin()) return { error: "Không có quyền" }

  try {
    await prisma.classEnrollment.delete({ where: { id: enrollmentId } })
    revalidatePath(REVALIDATE)
    return { success: true }
  } catch {
    return { error: "Lỗi hệ thống" }
  }
}

export async function addTeacherToClass(classId: string, userId: string, role: "HEAD" | "ASSISTANT") {
  if (!await requireAdmin()) return { error: "Không có quyền" }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.classTeacher.create({ data: { classId, userId, assignedRole: role } })
      if (role === "HEAD") {
        await tx.class.update({ where: { id: classId }, data: { headTeacherId: userId } })
      }
    })
    revalidatePath(REVALIDATE)
    return { success: true }
  } catch (e: any) {
    if (e.code === "P2002") return { error: "Giáo viên đã được phân công vào lớp này" }
    return { error: "Lỗi hệ thống" }
  }
}

export async function removeTeacherFromClass(classTeacherId: string) {
  if (!await requireAdmin()) return { error: "Không có quyền" }

  try {
    const ct = await prisma.classTeacher.findUnique({ where: { id: classTeacherId } })
    if (!ct) return { error: "Không tìm thấy" }

    await prisma.$transaction(async (tx) => {
      await tx.classTeacher.delete({ where: { id: classTeacherId } })
      if (ct.assignedRole === "HEAD") {
        await tx.class.update({ where: { id: ct.classId }, data: { headTeacherId: null } })
      }
    })
    revalidatePath(REVALIDATE)
    return { success: true }
  } catch {
    return { error: "Lỗi hệ thống" }
  }
}
