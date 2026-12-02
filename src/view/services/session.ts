const TOKEN_KEY = 'stryna_token'
const USER_KEY = 'stryna_user'

export interface SessionUser {
  id: number
  nama: string
  username: string
  email?: string | null
  role: string
}

function readStoredUser(): SessionUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) return null
    const user = JSON.parse(raw) as Partial<SessionUser>
    if (!user.id || !user.role) return null
    return user as SessionUser
  } catch {
    return null
  }
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

/**
 * Token kadaluarsa harus langsung mengembalikan pengguna ke halaman login.
 * 403 (misalnya akses booking orang lain) bukan session expired, jadi error
 * itu tetap ditampilkan halaman daripada menghapus session.
 */
export function handleSessionError(status?: number) {
  if (status !== 401) return

  clearSession()

  if (typeof window !== 'undefined' && window.location.pathname !== '/') {
    window.location.assign('/')
  }
}

/**
 * Pastikan role di localStorage masih cocok dengan data akun di backend.
 * Dipakai sebelum masuk ke halaman protected. Kalau backend tidak bisa
 * dihubungi, data lokal tetap dipakai supaya aplikasi tidak macet.
 */
export async function verifySession(): Promise<SessionUser | null> {
  const token = localStorage.getItem(TOKEN_KEY)
  if (!token) return null

  try {
    const response = await fetch(`${import.meta.env.VITE_API_URL || '/api'}/auth/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (response.status === 401) {
      clearSession()
      return null
    }

    if (!response.ok) return readStoredUser()

    const body = (await response.json()) as { success?: boolean; data?: SessionUser }
    const user = body.data
    if (!body.success || !user?.role) return readStoredUser()

    localStorage.setItem(USER_KEY, JSON.stringify({
      id: user.id,
      nama: user.nama,
      username: user.username,
      email: user.email,
      role: user.role,
    }))
    return user
  } catch {
    return readStoredUser()
  }
}
