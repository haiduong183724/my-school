import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { AcademicYearTable } from "./_components/academic-year-table"

export const metadata = { title: "Năm học" }

export default async function AcademicYearsPage() {
  const session = await auth()
  if (!session || session.user.role !== "ADMIN") redirect("/login")

  const years = await prisma.academicYear.findMany({
    include: { _count: { select: { classes: true } } },
    orderBy: { name: "desc" },
  })

  return (
    <div className="max-w-3xl">
      <AcademicYearTable years={years} />
    </div>
  )
}
