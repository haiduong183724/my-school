import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

export function formatDateTime(date: Date | string): string {
  return new Date(date).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export const GRADE_LEVEL_LABELS: Record<string, string> = {
  NHA_TRE: "Nhà trẻ (1–3 tuổi)",
  MAU_GIAO_BE: "Mẫu giáo bé (3–4 tuổi)",
  MAU_GIAO_NHO: "Mẫu giáo nhỡ (4–5 tuổi)",
  MAU_GIAO_LON: "Mẫu giáo lớn (5–6 tuổi)",
}

export const DOMAIN_LABELS: Record<string, string> = {
  NGON_NGU:  "Ngôn ngữ",
  GIAC_QUAN: "Giác quan",
  TOAN:      "Toán",
  THUC_HANH: "Thực hành cuộc sống",
  VAN_HOA:   "Văn hoá",
}

export const EVAL_RESULT_LABELS: Record<string, string> = {
  ACHIEVED: "Đạt",
  PROGRESSING: "Đang tiến bộ",
  NOT_YET: "Chưa đạt",
}

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Quản trị viên",
  TEACHER: "Giáo viên",
}
