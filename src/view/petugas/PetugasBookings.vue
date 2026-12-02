<template>
  <div class="admin-shell petugas-shell">
    <PetugasSidebar />
    <main class="admin-main">
      <header class="admin-topbar">
        <div class="admin-breadcrumb">Petugas <span>/</span> Daftar booking</div>
        <div class="admin-profile">
          <strong class="admin-profile-name">{{ profile?.nama || 'Petugas' }}</strong><span>{{ profile?.email || profile?.username || 'petugas' }}</span>
        </div>
      </header>
      <div class="admin-content">
        <div class="admin-page-heading">
          <div>
            <h1>Daftar booking</h1>
            <p>Pantau jadwal, pembayaran, dan aktivitas lapangan.</p>
          </div>
          <div class="admin-heading-actions">
            <button class="admin-month" type="button" @click="load" :disabled="loading">
              <RefreshCw :size="15" /> Muat ulang</button><button class="admin-primary-button" type="button" @click="router.push('/petugas/booking/baru')">
              <Plus :size="15" /> Booking penyewa
            </button>
          </div>
        </div>
        <div v-if="error" class="admin-alert" role="alert">{{ error }}</div>
        <div class="admin-stat-grid petugas-kpi-grid">
          <article class="admin-stat-card">
            <span>Booking hari ini</span><strong>{{ todayBookings }}</strong><small>{{ formatPetugasDate(localDate()) }}</small>
          </article>
          <article class="admin-stat-card">
            <span>Menunggu pembayaran</span><strong>{{ waiting }}</strong><small>Perlu pemeriksaan petugas</small>
          </article>
          <article class="admin-stat-card">
            <span>Booking aktif</span><strong>{{ active }}</strong><small>Menunggu pembayaran atau berjalan</small>
          </article>
          <article class="admin-stat-card">
            <span>Booking tercatat</span><strong>{{ meta.total }}</strong><small>Data terbaru dari database</small>
          </article>
        </div>
        <section class="admin-panel petugas-filters">
          <label class="petugas-search-label">
            <span>Cari booking</span>
            <span class="petugas-search-control">
              <Search :size="16" />
              <input
                v-model="filters.search"
                type="search"
                placeholder="Kode, penyewa, atau lapangan…"
                @input="setFilter" />
              <button
                v-if="filters.search"
                class="petugas-search-clear"
                type="button"
                aria-label="Hapus pencarian"
                @click.stop.prevent="clearSearch">
                <X :size="14" />
              </button>
            </span>
          </label>
          <label
            >Status<select v-model="filters.status" @change="setFilter">
              <option value="semua">Semua status</option>
              <option v-for="status in statuses" :key="status" :value="status">{{ statusLabel(status) }}</option>
            </select></label
          ><label>Tanggal<input v-model="filters.tanggal" type="date" @change="setFilter" /></label><label
            >Urutkan<select v-model="filters.sort" @change="setFilter">
              <option v-for="option in sortOptions" :key="option.value" :value="option.value">
                {{ option.label }}
              </option>
            </select></label
          >
        </section>
        <section class="admin-panel admin-table-panel">
          <div class="admin-panel-heading">
            <div>
              <h2>Aktivitas booking</h2>
              <p>{{ meta.total }} data sesuai filter · diproses di server</p>
            </div>
          </div>
          <div class="admin-table-wrap">
            <table class="admin-table petugas-table">
              <thead>
                <tr>
                  <th>Kode booking</th>
                  <th>Penyewa</th>
                  <th>Lapangan</th>
                  <th>Tanggal & jam</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="booking in rows" :key="booking.id">
                  <td>
                    <strong class="petugas-booking-code">{{ booking.kode_booking }}</strong>
                  </td>
                  <td>
                    <strong>{{ booking.penyewa_nama }}</strong><small>{{ booking.penyewa_username }}</small>
                  </td>
                  <td>
                    <strong>{{ booking.lapangan_nama }}</strong><small>{{ booking.jenis_lapangan }}</small>
                  </td>
                  <td>
                    {{ formatPetugasDate(String(booking.tanggal))
                    }}<small
                      >{{ String(booking.jam_mulai).slice(0, 5) }}–{{ String(booking.jam_selesai).slice(0, 5) }}</small
                    >
                  </td>
                  <td>{{ formatPetugasMoney(booking.total_biaya) }}</td>
                  <td>
                    <span class="petugas-status" :class="statusClass(booking.status)">{{
                      statusLabel(booking.status)
                    }}</span>
                  </td>
                  <td>
                    <button class="admin-row-link" type="button" @click="router.push(`/petugas/booking/${booking.id}`)">
                      <Eye :size="15" /> Detail
                    </button>
                  </td>
                </tr>
                <tr v-if="!loading && !rows.length">
                  <td colspan="7" class="admin-table-empty">
                    {{ meta.total ? 'Tidak ada booking yang sesuai filter.' : 'Belum ada data booking.' }}
                  </td>
                </tr>
                <tr v-if="loading">
                  <td colspan="7" class="admin-table-empty">Memuat booking…</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="admin-pagination">
            <span
              >{{ meta.total ? (meta.page - 1) * meta.limit + 1 : 0 }}–{{
                Math.min(meta.page * meta.limit, meta.total)
              }}
              dari {{ meta.total }} booking</span
            >
            <div>
              <button type="button" :disabled="page <= 1" @click="goPage(page - 1)">‹</button><button
                v-for="n in totalPages"
                :key="n"
                type="button"
                :class="{ 'is-current': n === page }"
                @click="goPage(n)"
              >
                {{ n }}</button><button type="button" :disabled="page >= totalPages" @click="goPage(page + 1)">›</button>
            </div>
          </div>
        </section>
        <footer class="admin-page-footer">STRYNA Petugas · Daftar booking</footer>
      </div>
    </main>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Eye, Plus, RefreshCw, Search, X } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import PetugasSidebar from './PetugasSidebar.vue'
import {
  formatPetugasDate,
  formatPetugasMoney,
  getPetugasApiError,
  getPetugasBookingsPaged,
  getPetugasProfile,
  type PetugasBooking,
  type PetugasBookingMeta,
  type PetugasProfile,
} from '../services/petugasService'
const router = useRouter()
const rows = ref<PetugasBooking[]>([])
const profile = ref<PetugasProfile | null>(null)
const meta = ref<PetugasBookingMeta>({
  total: 0,
  page: 1,
  limit: 10,
  total_pages: 1,
  statistik: { hari_ini: 0, menunggu: 0, aktif: 0 },
})
const loading = ref(true),
  error = ref(''),
  page = ref(1),
  pageSize = 10
const filters = reactive({ search: '', status: 'semua', tanggal: '', sort: 'created_at:desc' })
const statuses = ['menunggu_pembayaran', 'dibayar', 'selesai', 'dibatalkan']
const localDate = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const totalPages = computed(() => meta.value.total_pages)
const todayBookings = computed(() => meta.value.statistik?.hari_ini ?? 0)
const waiting = computed(() => meta.value.statistik?.menunggu ?? 0)
const active = computed(() => meta.value.statistik?.aktif ?? 0)
const sortOptions = [
  { value: 'created_at:desc', label: 'Terbaru' },
  { value: 'tanggal:asc', label: 'Tanggal terdekat' },
  { value: 'total_biaya:desc', label: 'Total terbesar' },
  { value: 'kode_booking:asc', label: 'Kode booking' },
  { value: 'penyewa_nama:asc', label: 'Nama penyewa' },
]
async function load() {
  loading.value = true
  error.value = ''
  const [sort, urutan] = filters.sort.split(':')
  try {
    const [result, user] = await Promise.all([
      getPetugasBookingsPaged({
        page: page.value,
        limit: pageSize,
        search: filters.search.trim(),
        status: filters.status === 'semua' ? '' : filters.status,
        tanggal: filters.tanggal,
        sort,
        urutan,
      }),
      getPetugasProfile(),
    ])
    rows.value = result.data
    meta.value = result.meta
    profile.value = user
    if (page.value > totalPages.value) {
      page.value = totalPages.value
      await load()
    }
  } catch (cause) {
    error.value = getPetugasApiError(cause)
  } finally {
    loading.value = false
  }
}
function statusLabel(status: string) {
  return (
    (
      {
        menunggu_pembayaran: 'Menunggu pembayaran',
        dibayar: 'Dibayar',
        selesai: 'Selesai',
        dibatalkan: 'Dibatalkan',
      } as Record<string, string>
    )[status] || status
  )
}
function statusClass(status: string) {
  return `status-${status}`
}
function setFilter() {
  page.value = 1
  load()
}
function clearSearch() {
  filters.search = ''
  setFilter()
}
function goPage(next: number) {
  if (next < 1 || next > totalPages.value) return
  page.value = next
  load()
}
onMounted(load)
</script>
<style src="../../assets/css/petugas.css"></style>
