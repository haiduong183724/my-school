import "next-auth"
import "next-auth/jwt"

declare module "next-auth" {
  interface User {
    role: "ADMIN" | "TEACHER"
  }
  interface Session {
    user: {
      id: string
      email: string
      name: string
      role: "ADMIN" | "TEACHER"
      image?: string | null
    }
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    role: "ADMIN" | "TEACHER"
  }
}
