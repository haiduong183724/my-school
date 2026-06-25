import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"
import * as fs from "fs"
import * as path from "path"

const prisma = new PrismaClient()

const DOMAIN_MAP: Record<string, string> = {
  "NGÔN NGỮ": "NGON_NGU",
  "GIÁC QUAN": "GIAC_QUAN",
  "TOÁN": "TOAN",
  "THỰC HÀNH CUỘC SỐNG": "THUC_HANH",
  "VĂN HOÁ": "VAN_HOA",
}

async function main() {
  console.log("🌱 Seeding database...")

  // Clean existing data
  await prisma.lessonCatalog.deleteMany()
  await prisma.evaluation.deleteMany()
  await prisma.lesson.deleteMany()
  await prisma.classTeacher.deleteMany()
  await prisma.classEnrollment.deleteMany()
  await prisma.class.deleteMany()
  await prisma.academicYear.deleteMany()
  await prisma.student.deleteMany()
  await prisma.user.deleteMany()

  // ─── Users ────────────────────────────────────────────────────────────────
  const adminHash = await bcrypt.hash("admin123", 10)
  const teacherHash = await bcrypt.hash("teacher123", 10)

  const admin = await prisma.user.create({
    data: {
      email: "admin@truong.edu.vn",
      passwordHash: adminHash,
      name: "Quản trị viên",
      role: "ADMIN",
    },
  })

  const teacher1 = await prisma.user.create({
    data: {
      email: "lanphuong@truong.edu.vn",
      passwordHash: teacherHash,
      name: "Nguyễn Thị Lan Phương",
      role: "TEACHER",
    },
  })

  const teacher2 = await prisma.user.create({
    data: {
      email: "mylinh@truong.edu.vn",
      passwordHash: teacherHash,
      name: "Trần Mỹ Linh",
      role: "TEACHER",
    },
  })

  // ─── Academic year ────────────────────────────────────────────────────────
  const year = await prisma.academicYear.create({
    data: {
      name: "2024-2025",
      startDate: new Date("2024-09-02"),
      endDate: new Date("2025-05-31"),
      isCurrent: true,
    },
  })

  // ─── Classes ──────────────────────────────────────────────────────────────
  const classBuom = await prisma.class.create({
    data: {
      name: "Lớp Bướm",
      gradeLevel: "MAU_GIAO_LON",
      academicYearId: year.id,
      headTeacherId: teacher1.id,
      capacity: 25,
    },
  })

  const classSao = await prisma.class.create({
    data: {
      name: "Lớp Sao",
      gradeLevel: "MAU_GIAO_NHO",
      academicYearId: year.id,
      headTeacherId: teacher2.id,
      capacity: 25,
    },
  })

  // ─── Assign teachers ──────────────────────────────────────────────────────
  await prisma.classTeacher.createMany({
    data: [
      { classId: classBuom.id, userId: teacher1.id, assignedRole: "HEAD" },
      { classId: classSao.id, userId: teacher2.id, assignedRole: "HEAD" },
    ],
  })

  // ─── Students ─────────────────────────────────────────────────────────────
  const studentsBuom = await Promise.all([
    prisma.student.create({
      data: {
        fullName: "Trần Minh An",
        dateOfBirth: new Date("2019-03-15"),
        gender: "MALE",
        parentName: "Trần Văn Bình",
        parentPhone: "0901234561",
      },
    }),
    prisma.student.create({
      data: {
        fullName: "Lê Thị Bảo Châu",
        dateOfBirth: new Date("2019-07-22"),
        gender: "FEMALE",
        parentName: "Lê Văn Dũng",
        parentPhone: "0901234562",
      },
    }),
    prisma.student.create({
      data: {
        fullName: "Phạm Gia Huy",
        dateOfBirth: new Date("2019-01-10"),
        gender: "MALE",
        parentName: "Phạm Thị Hoa",
        parentPhone: "0901234563",
      },
    }),
    prisma.student.create({
      data: {
        fullName: "Nguyễn Hoàng Khánh",
        dateOfBirth: new Date("2019-05-20"),
        gender: "MALE",
        parentName: "Nguyễn Thị Thu",
        parentPhone: "0901234564",
      },
    }),
    prisma.student.create({
      data: {
        fullName: "Võ Ngọc Linh",
        dateOfBirth: new Date("2019-09-08"),
        gender: "FEMALE",
        parentName: "Võ Văn Tâm",
        parentPhone: "0901234565",
      },
    }),
  ])

  const studentsSao = await Promise.all([
    prisma.student.create({
      data: {
        fullName: "Đặng Thái Bình",
        dateOfBirth: new Date("2020-02-14"),
        gender: "MALE",
        parentName: "Đặng Văn Hải",
        parentPhone: "0901234566",
      },
    }),
    prisma.student.create({
      data: {
        fullName: "Lý Thanh Mai",
        dateOfBirth: new Date("2020-06-30"),
        gender: "FEMALE",
        parentName: "Lý Thị Phượng",
        parentPhone: "0901234567",
      },
    }),
    prisma.student.create({
      data: {
        fullName: "Phan Anh Tuấn",
        dateOfBirth: new Date("2020-04-17"),
        gender: "MALE",
        parentName: "Phan Văn Quý",
        parentPhone: "0901234568",
      },
    }),
  ])

  // ─── Enroll students ──────────────────────────────────────────────────────
  await prisma.classEnrollment.createMany({
    data: [
      ...studentsBuom.map((s) => ({ studentId: s.id, classId: classBuom.id })),
      ...studentsSao.map((s) => ({ studentId: s.id, classId: classSao.id })),
    ],
  })

  // ─── Lesson Catalog ───────────────────────────────────────────────────────
  const catalogPath = path.join(process.cwd(), "lessons_extracted.json")
  if (fs.existsSync(catalogPath)) {
    const lessons: Array<{ domain: string; num: number; title: string; description: string }> = JSON.parse(
      fs.readFileSync(catalogPath, "utf-8")
    )
    const catalogData = lessons
      .filter((l) => DOMAIN_MAP[l.domain])
      .map((l) => ({
        domain: DOMAIN_MAP[l.domain] as any,
        lessonNum: l.num,
        title: l.title || `Bài ${l.num}`,
        description: l.description || null,
      }))
    await prisma.lessonCatalog.createMany({ data: catalogData })
    console.log(`📚 LessonCatalog: ${catalogData.length} bài`)
  } else {
    console.log("⚠️  lessons_extracted.json không tìm thấy, bỏ qua LessonCatalog")
  }

  console.log("\n✅ Seed hoàn tất!")
  console.log("─────────────────────────────────────")
  console.log("📧 Admin:   admin@truong.edu.vn / admin123")
  console.log("📧 GV 1:    lanphuong@truong.edu.vn / teacher123")
  console.log("📧 GV 2:    mylinh@truong.edu.vn / teacher123")
  console.log("─────────────────────────────────────")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
