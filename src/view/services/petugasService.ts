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
  (error) => {
    handleSessionError(error?.response?.status)
    return Promise.reject(error)
  },
)

export interface PetugasProfile { id: number; nama: string; username: string; email?: string | null; role: 'petugas'; no_hp?: string | null }
export interface PetugasBooking {
  id: number; kode_booking: string; status: string; tanggal: string; jam_mulai: string; jam_selesai: string
  durasi_jam: number | string; total_biaya: number | string; penyewa_nama: string; penyewa_username: string
  lapangan_nama: string; jenis_lapangan: string; no_hp?: string | null
}
export interface PetugasBookingMeta {
  total: number
  page: number
  limit: number
  total_pages: number
  statistik?: { hari_ini: number; menunggu: number; aktif: number }
}
export interface PetugasFieldOption { id: number; nama: string; gambar?: string | null; jam_buka: string; jam_tutup: string }
export interface PetugasTenantOption { id: number; nama: string; username: string; no_hp?: string | null }

function assertSuccess<T>(body: { success: boolean; message?: string; data: T }): T {
  if (!body.success) throw new Error(body.message || 'Permintaan tidak berhasil.')
  return body.data
}

export async function getPetugasProfile() {
  const { data } = await api.get<{ success: boolean; message?: string; data: PetugasProfile }>('/auth/profile')
  return assertSuccess(data)
}
export async function getPetugasBookings() {
  const { data } = await api.get<{ success: boolean; message?: string; data: PetugasBooking[] }>('/booking')
  return assertSuccess(data)
}
export async function getPetugasBookingsPaged(params: {
  page: number
  limit: number
  search?: string
  status?: string
  tanggal?: string
  sort?: string
  urutan?: string
}) {
  const { data } = await api.get<{
    success: boolean
    message?: string
    data: PetugasBooking[]
    meta: PetugasBookingMeta
  }>('/booking', { params })
  if (!data.success) throw new Error(data.message || 'Daftar booking tidak dapat dimuat.')
  return { data: data.data, meta: data.meta }
}
export async function getPetugasBooking(id: number) {
  const { data } = await api.get<{ success: boolean; message?: string; data: PetugasBooking }>(`/booking/${id}/bukti`)
  return assertSuccess(data)
}
export async function getPetugasFormOptions() {
  const { data } = await api.get<{ success: boolean; message?: string; data: { penyewa: PetugasTenantOption[]; lapangan: PetugasFieldOption[] } }>('/booking/opsi-formulir')
  return assertSuccess(data)
}
export async function getPetugasSchedule(fieldId: number, date: string) {
  const { data } = await api.get<{ success: boolean; message?: string; data: Array<{ jam_mulai: string; jam_selesai: string; status: string }> }>('/booking/jadwal', { params: { lapangan_id: fieldId, tanggal: date } })
  return assertSuccess(data)
}
export async function createPetugasBooking(input: { user_id: number; lapangan_id: number; tanggal: string; jam_mulai: string; jam_selesai: string }) {
  const { data } = await api.post<{ success: boolean; message?: string; data: PetugasBooking }>('/booking', input)
  if (!data.success) throw new Error(data.message || 'Booking gagal disimpan.')
  return data
}
async function updateStatus(id: number, action: 'bayar' | 'batal-petugas' | 'selesai') {
  const { data } = await api.put<{ success: boolean; message?: string }>(`/booking/${id}/${action}`)
  if (!data.success) throw new Error(data.message || 'Status booking gagal diperbarui.')
  return data
}
export const confirmPetugasPayment = (id: number) => updateStatus(id, 'bayar')
export const cancelPetugasBooking = (id: number) => updateStatus(id, 'batal-petugas')
export const completePetugasBooking = (id: number) => updateStatus(id, 'selesai')
export async function logoutPetugas() {
  try { await api.post('/auth/logout') } finally {
    localStorage.removeItem('stryna_token')
    localStorage.removeItem('stryna_user')
  }
}
export function getPetugasApiError(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    if (error.response?.status === 401) return 'Sesi petugas berakhir. Silakan login kembali.'
    if (error.response?.status === 403) return 'Kamu tidak memiliki akses ke data ini.'
    if (error.response?.data?.message) return error.response.data.message
    if (error.code === 'ERR_NETWORK') return 'Tidak dapat terhubung ke backend STRYNA. Pastikan server berjalan.'
  }
  return error instanceof Error ? error.message : 'Terjadi kesalahan saat memuat data.'
}
export function formatPetugasDate(value: string) {
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`)
  return Number.isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(date)
}
export function formatPetugasMoney(value: number | string) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value) || 0)
}
