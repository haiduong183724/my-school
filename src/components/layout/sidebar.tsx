"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Users,
  School,
  GraduationCap,
  CalendarDays,
  ClipboardList,
  BookOpen,
} from "lucide-react"
import { cn } from "@/lib/utils"

const adminNav = [
  {
    href: "/admin",
    label: "Tổng quan",
    icon: LayoutDashboard,
    exact: true,
  },
  { href: "/admin/students", label: "Học sinh", icon: Users },
  { href: "/admin/classes", label: "Lớp học", icon: School },
  { href: "/admin/teachers", label: "Giáo viên", icon: GraduationCap },
  { href: "/admin/lessons", label: "Bài học", icon: BookOpen },
  { href: "/admin/academic-years", label: "Năm học", icon: CalendarDays },
]

const teacherNav = [
  { href: "/teacher", label: "Lớp của tôi", icon: School, exact: true },
  { href: "/teacher/lessons", label: "Bài học", icon: BookOpen },
  { href: "/teacher/evaluations", label: "Đánh giá", icon: ClipboardList },
]

interface SidebarProps {
  role: string
  userName: string
}

export function Sidebar({ role, userName }: SidebarProps) {
  const pathname = usePathname()
  const navItems = role === "ADMIN" ? adminNav : teacherNav
  const initials = userName
    .split(" ")
    .slice(-2)
    .map((w) => w[0])
    .join("")
    .toUpperCase()

  return (
    <aside className="flex flex-col w-[220px] shrink-0 h-full bg-primary text-white">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-14 border-b border-white/10">
        <div className="w-8 h-8 bg-white/15 rounded-lg flex items-center justify-center shrink-0">
          <BookOpen className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold leading-tight truncate">Mầm Non</p>
          <p className="text-[11px] text-white/55 leading-tight">
            {role === "ADMIN" ? "Quản trị viên" : "Giáo viên"}
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2.5 py-3 overflow-y-auto space-y-0.5">
        {navItems.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-white/15 text-white"
                  : "text-white/60 hover:text-white hover:bg-white/10"
              )}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* User info */}
      <div className="px-3 py-3 border-t border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-[11px] font-bold shrink-0">
            {initials}
          </div>
          <p className="text-sm font-medium text-white truncate min-w-0">
            {userName}
          </p>
        </div>
      </div>
    </aside>
  )
}
