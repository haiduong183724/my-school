"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { academicYearSchema } from "@/lib/validations/academic-year"

async function requireAdmin() {
  const session = await auth()
  if (!session || session.user.role !== "ADMIN") throw new Error("Unauthorized")
}

export async function createAcademicYear(raw: unknown) {
  await requireAdmin()
  const parsed = academicYearSchema.safeParse(raw)
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors }

  try {
    const year = await prisma.academicYear.create({
      data: {
        name: parsed.data.name.trim(),
        startDate: new Date(parsed.data.startDate),
        endDate: new Date(parsed.data.endDate),
      },
    })
    revalidatePath("/admin/academic-years")
    return { success: true, year }
  } catch (e: any) {
    if (e.code === "P2002") return { error: { name: ["Tên năm học đã tồn tại"] } }
    return { error: { _form: ["Lỗi hệ thống, thử lại sau"] } }
  }
}

export async function updateAcademicYear(id: string, raw: unknown) {
  await requireAdmin()
  const parsed = academicYearSchema.safeParse(raw)
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors }

  try {
    const year = await prisma.academicYear.update({
      where: { id },
      data: {
        name: parsed.data.name.trim(),
        startDate: new Date(parsed.data.startDate),
        endDate: new Date(parsed.data.endDate),
      },
    })
    revalidatePath("/admin/academic-years")
    return { success: true, year }
  } catch (e: any) {
    if (e.code === "P2002") return { error: { name: ["Tên năm học đã tồn tại"] } }
    return { error: { _form: ["Lỗi hệ thống, thử lại sau"] } }
  }
}

export async function deleteAcademicYear(id: string) {
  await requireAdmin()
  try {
    await prisma.academicYear.delete({ where: { id } })
    revalidatePath("/admin/academic-years")
    return { success: true }
  } catch {
    return { error: "Không thể xóa (năm học này còn lớp học liên quan)" }
  }
}

export async function setCurrentAcademicYear(id: string) {
  await requireAdmin()
  try {
    await prisma.$transaction([
      prisma.academicYear.updateMany({ data: { isCurrent: false } }),
      prisma.academicYear.update({ where: { id }, data: { isCurrent: true } }),
    ])
    revalidatePath("/admin/academic-years")
    revalidatePath("/admin/classes")
    return { success: true }
  } catch {
    return { error: "Lỗi hệ thống" }
  }
}
