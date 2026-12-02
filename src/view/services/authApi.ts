import axios from 'axios'

export type UserRole = 'penyewa' | 'petugas' | 'admin'

export interface AuthUser {
  id: number
  nama: string
  username: string
  email?: string | null
  role: UserRole
}

interface ApiResponse<T> {
  success: boolean
  message: string
  token?: string
  user?: T
}

const authClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
})

export async function login(identifier: string, password: string) {
  const { data } = await authClient.post<ApiResponse<AuthUser>>('/auth/login', {
    identifier,
    password,
  })

  if (!data.success || !data.token || !data.user) {
    throw new Error(data.message || 'Login gagal. Silakan coba lagi.')
  }

  return { token: data.token, user: data.user, message: data.message }
}

export async function register(input: {
  nama: string
  email: string
  password: string
  no_hp: string
}) {
  const { data } = await authClient.post<ApiResponse<never>>('/auth/register', input)

  if (!data.success) {
    throw new Error(data.message || 'Pendaftaran gagal. Silakan coba lagi.')
  }

  return data
}

export function getApiErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    if (error.response?.data?.message) return error.response.data.message
    if (error.code === 'ERR_NETWORK') {
      return 'Tidak dapat terhubung ke server. Pastikan backend STRYNA sedang berjalan.'
    }
  }

  return error instanceof Error ? error.message : 'Terjadi kesalahan. Silakan coba lagi.'
}
