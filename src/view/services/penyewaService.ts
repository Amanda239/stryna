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

export interface PenyewaProfile { id: number; nama: string; username: string; email?: string | null; role: 'penyewa' }
export interface PenyewaBooking {
  id: number; kode_booking: string; lapangan_id: number; lapangan_nama: string; jenis_lapangan: string
  gambar?: string | null; tanggal: string; jam_mulai: string; jam_selesai: string
  durasi_jam: number | string; total_biaya: number | string; status: string; created_at?: string
}
export interface PenyewaField {
  id: number; nama: string; jenis_id: number; jenis_nama: string; gambar: string | null
  jam_buka: string; jam_tutup: string; jam_mulai_lampu: string; deskripsi: string | null
}
export interface PenyewaTariff { lapangan_id: number; tipe_hari: 'weekday' | 'weekend'; pakai_lampu: number | boolean; harga_per_jam: number | string }
export interface PenyewaScheduleEntry { id: number; jam_mulai: string; jam_selesai: string; status: string }

interface Response<T> { success: boolean; message?: string; data: T }
function unwrap<T>(response: Response<T>) {
  if (!response.success) throw new Error(response.message || 'Permintaan gagal.')
  return response.data
}

export async function getPenyewaProfile() {
  const { data } = await api.get<Response<PenyewaProfile>>('/auth/profile')
  return unwrap(data)
}
export async function getPenyewaBookings() {
  const { data } = await api.get<Response<PenyewaBooking[]>>('/booking/riwayat')
  return unwrap(data)
}
export async function getPenyewaHome() {
  const [profile, bookings] = await Promise.all([getPenyewaProfile(), getPenyewaBookings()])
  return { profile, bookings }
}
export async function getPenyewaBooking(id: number) {
  const { data } = await api.get<Response<PenyewaBooking>>(`/booking/${id}/bukti`)
  return unwrap(data)
}
export async function getPenyewaOptions() {
  const { data } = await api.get<Response<{ lapangan: PenyewaField[]; tarif: PenyewaTariff[] }>>('/booking/opsi-penyewa')
  return unwrap(data)
}
export async function getPenyewaSchedule(fieldId: number, date: string) {
  const { data } = await api.get<Response<PenyewaScheduleEntry[]>>('/booking/jadwal', { params: { lapangan_id: fieldId, tanggal: date } })
  return unwrap(data)
}
export async function createPenyewaBooking(input: { lapangan_id: number; tanggal: string; jam_mulai: string; jam_selesai: string }) {
  const { data } = await api.post<Response<PenyewaBooking>>('/booking', input)
  return { ...data, data: unwrap(data) }
}
export async function cancelPenyewaBooking(id: number) {
  const { data } = await api.put<{ success: boolean; message?: string }>(`/booking/${id}/batal`)
  if (!data.success) throw new Error(data.message || 'Booking tidak dapat dibatalkan.')
  return data
}
export async function logoutPenyewa() {
  try { await api.post('/auth/logout') } finally {
    localStorage.removeItem('stryna_token')
    localStorage.removeItem('stryna_user')
  }
}
export function getPenyewaError(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    if (error.response?.data?.message) return error.response.data.message
    if (error.code === 'ERR_NETWORK') return 'Tidak dapat terhubung ke backend STRYNA.'
  }
  return error instanceof Error ? error.message : 'Terjadi kesalahan.'
}
export function formatPenyewaDate(value: string) {
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`)
  return Number.isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(date)
}
export function formatPenyewaMoney(value: number | string) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value) || 0)
}
