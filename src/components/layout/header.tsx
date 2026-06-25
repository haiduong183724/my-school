"use client"

import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import { LogOut, ChevronDown } from "lucide-react"
import { useState, useRef, useEffect } from "react"
import { cn } from "@/lib/utils"

const PAGE_TITLES: Record<string, string> = {
  "/admin": "Tổng quan",
  "/admin/students": "Học sinh",
  "/admin/classes": "Lớp học",
  "/admin/teachers": "Giáo viên",
  "/admin/lessons": "Bài học",
  "/admin/academic-years": "Năm học",
  "/teacher": "Lớp của tôi",
  "/teacher/lessons": "Bài học",
  "/teacher/evaluations": "Đánh giá",
}

function getPageTitle(pathname: string): string {
  // Exact match
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname]
  // Partial match from most specific to least
  const segments = Object.keys(PAGE_TITLES).sort((a, b) => b.length - a.length)
  const match = segments.find((k) => pathname.startsWith(k + "/"))
  return match ? PAGE_TITLES[match] : "Dashboard"
}

interface HeaderProps {
  user: {
    name: string
    email: string
    role: string
  }
}

export function Header({ user }: HeaderProps) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const title = getPageTitle(pathname)

  // Close on outside click
  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    if (open) document.addEventListener("mousedown", onClickOutside)
    return () => document.removeEventListener("mousedown", onClickOutside)
  }, [open])

  return (
    <header className="h-14 bg-card border-b border-border flex items-center justify-between px-5 shrink-0">
      <h1 className="text-[15px] font-semibold text-foreground">{title}</h1>

      {/* User menu */}
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-muted"
          aria-expanded={open}
        >
          <span className="font-medium text-foreground">{user.name}</span>
          <ChevronDown
            className={cn(
              "w-3.5 h-3.5 text-muted-foreground transition-transform",
              open && "rotate-180"
            )}
          />
        </button>

        {open && (
          <div className="absolute right-0 top-full mt-1 w-52 bg-card border border-border rounded-xl shadow-lg z-50 overflow-hidden">
            <div className="px-3 py-2.5 border-b border-border">
              <p className="text-xs font-medium text-foreground truncate">
                {user.name}
              </p>
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {user.email}
              </p>
            </div>
            <div className="py-1">
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-muted-foreground hover:text-destructive hover:bg-muted/50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Đăng xuất
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
