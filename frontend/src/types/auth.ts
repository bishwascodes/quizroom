export interface HostAccount {
  id: number
  email: string
  displayName: string
}

export interface LoginRequest {
  email: string
  password: string
  // keeps the cookie after the browser closes (14 days)
  rememberMe: boolean
}

export interface RegisterRequest {
  displayName: string
  email: string
  password: string
}
