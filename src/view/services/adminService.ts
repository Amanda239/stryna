import axios from 'axios'
import { handleSessionError } from './session'

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('stryna_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    handleSessionError(error?.response?.status)

    // Export memakai responseType: 'blob'. Kalau backend mengirim error JSON,
    // axios tetap mengembalikannya sebagai Blob — ubah jadi Error yang terbaca.
    const body = error?.response?.data
    if (body instanceof Blob && body.type.includes('application/json')) {
      try {
        const parsed = JSON.parse(await body.text()) as { message?: string }
        if (parsed.message) error = new Error(parsed.message)
      } catch {
        // Biarkan error asli kalau isinya bukan JSON valid.
      }
    }

    return Promise.reject(error)
  },
)

interface ListResponse<T> {
  success: boolean
  message: string
  data: T[]
}

export interface AdminField {
  id: number
  jenis_id: number
  nama: string
  jenis_nama: string
  jam_buka?: string
  jam_tutup?: string
  jam_mulai_lampu?: string
  gambar: string | null
  status: 'aktif' | 'nonaktif'
  deskripsi: string | null
}

export interface AdminUser {
  id: number
  nama: string
  username: string
  role: string
  is_active: number | boolean
  email?: string | null
  no_hp?: string | null
}

export interface AdminFieldType {
  id: number
  nama: string
  deskripsi?: string | null
}

export interface AdminTariff {
  id: number
  lapangan_id: number
  lapangan_nama: string
  tipe_hari: string
  pakai_lampu: number | boolean
  harga_per_jam: number | string
}

export interface AdminAuditEntry {
  id: number
  aksi: string
  detail: string | null
  nama_user: string | null
  waktu: string
  username?: string | null
  kode_booking?: string | null
  ip_address?: string | null
}

export interface RevenueEntry {
  id?: number
  kode_booking?: string
  nama_penyewa?: string
  nama_lapangan: string
  jenis_lapangan?: string
  tanggal: string
  durasi_jam?: number
  total_biaya: number | string
  status?: string
}

export interface RevenuePerField {
  lapangan_id: number
  nama_lapangan: string
  jenis_lapangan: string
  jumlah_transaksi: number | string
  total_pendapatan: number | string
}

interface RevenueResponse {
  success: boolean
  message: string
  ringkasan: {
    jumlah_transaksi: number
    total_pendapatan: number
    per_lapangan?: RevenuePerField[]
  }
  data: RevenueEntry[]
}

export interface AdminDashboardData {
  fields: AdminField[]
  users: AdminUser[]
  revenue: RevenueResponse['ringkasan']
  revenueEntries: RevenueEntry[]
}

export interface AdminUserInput {
  nama: string
  email: string
  username?: string
  no_hp?: string
  role: 'penyewa' | 'petugas' | 'admin'
  password?: string
}

export interface AdminTariffInput {
  lapangan_id: number
  tipe_hari: 'weekday' | 'weekend'
  pakai_lampu: 0 | 1
  harga_per_jam: number
}

export interface AdminRevenueReport {
  ringkasan: {
    jumlah_transaksi: number
    total_pendapatan: number
    per_lapangan?: RevenuePerField[]
  }
  data: RevenueEntry[]
}

export interface AdminAuditPage {
  data: AdminAuditEntry[]
  pagination: { page: number; limit: number; total: number; total_pages: number }
  filters: { actions: string[] }
}

function ensureSuccess<T>(response: ListResponse<T>) {
  if (!response.success) throw new Error(response.message || 'Gagal mengambil data.')
  return response.data
}

export async function getAdminDashboardData(
  startDate: string,
  endDate: string,
): Promise<AdminDashboardData> {
  const [fields, users, revenue] = await Promise.all([
    api.get<ListResponse<AdminField>>('/lapangan'),
    api.get<ListResponse<AdminUser>>('/users'),
    api.get<RevenueResponse>('/laporan/pendapatan', {
      params: { tanggal_mulai: startDate, tanggal_selesai: endDate },
    }),
  ])

  if (!revenue.data.success) {
    throw new Error(revenue.data.message || 'Gagal mengambil data pendapatan.')
  }

  return {
    fields: ensureSuccess(fields.data),
    users: ensureSuccess(users.data),
    revenue: revenue.data.ringkasan,
    revenueEntries: revenue.data.data,
  }
}

export async function logoutAdmin() {
  await api.post('/auth/logout')
}

export async function getAdminFieldTypes() {
  const [types, fields] = await Promise.all([
    api.get<ListResponse<AdminFieldType>>('/jenis-lapangan'),
    api.get<ListResponse<AdminField>>('/lapangan'),
  ])
  return { types: ensureSuccess(types.data), fields: ensureSuccess(fields.data) }
}

export async function saveAdminFieldType(id: number | null, input: Pick<AdminFieldType, 'nama' | 'deskripsi'>) {
  const response = id
    ? await api.put<{ success: boolean; message: string }>(`/jenis-lapangan/${id}`, input)
    : await api.post<{ success: boolean; message: string }>('/jenis-lapangan', input)
  if (!response.data.success) throw new Error(response.data.message || 'Gagal menyimpan jenis lapangan.')
  return response.data
}

export async function deleteAdminFieldType(id: number) {
  const { data } = await api.delete<{ success: boolean; message: string }>(`/jenis-lapangan/${id}`)
  if (!data.success) throw new Error(data.message || 'Gagal menghapus jenis lapangan.')
  return data
}

export async function getAdminTariffs() {
  const [tariffs, fields] = await Promise.all([
    api.get<ListResponse<AdminTariff>>('/tarif'),
    api.get<ListResponse<AdminField>>('/lapangan'),
  ])
  return { tariffs: ensureSuccess(tariffs.data), fields: ensureSuccess(fields.data) }
}

export async function saveAdminTariff(id: number | null, input: AdminTariffInput) {
  const response = id
    ? await api.put<{ success: boolean; message: string }>(`/tarif/${id}`, input)
    : await api.post<{ success: boolean; message: string }>('/tarif', input)
  if (!response.data.success) throw new Error(response.data.message || 'Gagal menyimpan tarif.')
  return response.data
}

export async function deleteAdminTariff(id: number) {
  const { data } = await api.delete<{ success: boolean; message: string }>(`/tarif/${id}`)
  if (!data.success) throw new Error(data.message || 'Gagal menghapus tarif.')
  return data
}

export async function getAdminUsers() {
  const { data } = await api.get<ListResponse<AdminUser>>('/users')
  return ensureSuccess(data)
}

export async function saveAdminUser(id: number | null, input: AdminUserInput) {
  const response = id
    ? await api.put<{ success: boolean; message: string }>(`/users/${id}`, input)
    : await api.post<{ success: boolean; message: string }>('/users', input)
  if (!response.data.success) throw new Error(response.data.message || 'Gagal menyimpan pengguna.')
  return response.data
}

export async function updateAdminUserPassword(id: number, password: string) {
  const { data } = await api.patch<{ success: boolean; message: string }>(`/users/${id}/password`, { password })
  if (!data.success) throw new Error(data.message || 'Gagal mengubah password.')
  return data
}

export async function deleteAdminUser(id: number) {
  const { data } = await api.delete<{ success: boolean; message: string }>(`/users/${id}`)
  if (!data.success) throw new Error(data.message || 'Gagal menghapus pengguna.')
  return data
}

export async function updateAdminUserStatus(id: number, isActive: boolean) {
  const { data } = await api.patch<{ success: boolean; message: string }>(`/users/${id}/status`, { is_active: isActive })
  if (!data.success) throw new Error(data.message || 'Gagal mengubah status pengguna.')
  return data
}

export async function getAdminFields() {
  const { data } = await api.get<ListResponse<AdminField>>('/lapangan')
  return ensureSuccess(data)
}

export async function getAdminField(id: number) {
  const { data } = await api.get<{ success: boolean; message?: string; data: AdminField }>(`/lapangan/${id}`)
  if (!data.success || !data.data) throw new Error(data.message || 'Lapangan tidak ditemukan.')
  return data.data
}

export async function getAdminFieldTypeOptions() {
  const { data } = await api.get<ListResponse<AdminFieldType>>('/jenis-lapangan')
  return ensureSuccess(data)
}

export async function saveAdminField(id: number | null, form: FormData) {
  const response = id
    ? await api.put<{ success: boolean; message: string }>(`/lapangan/${id}`, form)
    : await api.post<{ success: boolean; message: string }>('/lapangan', form)
  if (!response.data.success) throw new Error(response.data.message || 'Gagal menyimpan data lapangan.')
  return response.data
}

export async function deleteAdminField(id: number) {
  const { data } = await api.delete<{ success: boolean; message: string }>(`/lapangan/${id}`)
  if (!data.success) throw new Error(data.message || 'Gagal menghapus lapangan.')
  return data
}

export async function getAdminRevenueReport(start: string, end: string, fieldId = '') {
  const { data } = await api.get<RevenueResponse>('/laporan/pendapatan', {
    params: { tanggal_mulai: start, tanggal_selesai: end, ...(fieldId ? { lapangan_id: fieldId } : {}) },
  })
  if (!data.success) throw new Error(data.message || 'Gagal mengambil rekap pendapatan.')
  return data
}

export async function exportAdminRevenueReport(start: string, end: string, fieldId = '') {
  const { data } = await api.get<Blob>('/laporan/pendapatan/export', {
    params: { tanggal_mulai: start, tanggal_selesai: end, ...(fieldId ? { lapangan_id: fieldId } : {}) },
    responseType: 'blob',
  })

  if (data.type.includes('application/json')) {
    const parsed = JSON.parse(await data.text()) as { message?: string }
    throw new Error(parsed.message || 'Gagal mengekspor rekap pendapatan.')
  }

  return data
}

export async function getAdminAuditLogs(filters: {
  search?: string
  aksi?: string
  tanggal_mulai?: string
  tanggal_selesai?: string
  urutan?: 'asc' | 'desc'
  page?: number
  limit?: number
}) {
  const { data } = await api.get<{ success: boolean; message: string } & AdminAuditPage>('/audit-log', { params: filters })
  if (!data.success) throw new Error(data.message || 'Gagal mengambil audit log.')
  return data
}

export function getAdminApiError(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    if (error.response?.status === 401 || error.response?.status === 403) {
      return 'Sesi admin tidak valid atau tidak memiliki akses. Silakan login kembali.'
    }
    if (error.response?.data?.message) return error.response.data.message
    if (error.code === 'ERR_NETWORK') {
      return 'Tidak dapat terhubung ke backend STRYNA. Pastikan server berjalan.'
    }
  }
  return error instanceof Error ? error.message : 'Gagal memuat dashboard.'
}
