import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export default auth((req) => {
  const { nextUrl } = req
  const pathname = nextUrl.pathname
  const session = req.auth
  const isLoggedIn = !!session
  const role = session?.user?.role

  // Admin routes: chỉ ADMIN
  if (pathname.startsWith("/admin")) {
    if (!isLoggedIn) {
      const loginUrl = new URL("/login", nextUrl)
      loginUrl.searchParams.set("callbackUrl", pathname)
      return NextResponse.redirect(loginUrl)
    }
    if (role !== "ADMIN") {
      return NextResponse.redirect(new URL("/teacher", nextUrl))
    }
  }

  // Teacher routes: cả ADMIN và TEACHER
  if (pathname.startsWith("/teacher")) {
    if (!isLoggedIn) {
      const loginUrl = new URL("/login", nextUrl)
      loginUrl.searchParams.set("callbackUrl", pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  // Redirect user đã đăng nhập ra khỏi trang login
  if (pathname === "/login" && isLoggedIn) {
    const to = role === "ADMIN" ? "/admin" : "/teacher"
    return NextResponse.redirect(new URL(to, nextUrl))
  }

  return NextResponse.next()
})

export const config = {
  matcher: [
    "/((?!api/auth|_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
