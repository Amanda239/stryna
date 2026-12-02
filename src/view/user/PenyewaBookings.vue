<template>
  <div class="admin-shell user-shell">
    <PenyewaSidebar />
    <main class="admin-main">
      <header class="admin-topbar">
        <div class="admin-breadcrumb">Penyewa <span>/</span> Booking saya</div>
        <div class="admin-profile">
          <strong class="admin-profile-name">{{ profile?.nama || 'Penyewa' }}</strong><span>{{ profile?.email || profile?.username || 'penyewa' }}</span>
        </div>
      </header>
      <div class="admin-content">
        <div class="admin-page-heading">
          <div>
            <h1>Booking saya</h1>
            <p>Semua rencana bermain dan status booking-mu.</p>
          </div>
          <div class="admin-heading-actions">
            <button class="admin-month" type="button" @click="load" :disabled="loading">
              <RefreshCw :size="15" /> Muat ulang</button><button class="admin-primary-button" type="button" @click="router.push('/penyewa/jadwal')">
              <Plus :size="15" /> Booking baru
            </button>
          </div>
        </div>
        <div v-if="error" class="admin-alert" role="alert">{{ error }}</div>
        <nav class="user-status-tabs" aria-label="Filter status booking">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            :class="{ 'is-active': filters.status === tab.key }"
            @click="setStatus(tab.key)"
          >
            {{ tab.label }} <span>{{ countFor(tab.key) }}</span>
          </button>
        </nav>
        <div class="user-booking-filter">
          <label class="admin-search"><Search :size="16" /><input
              v-model="filters.search"
              type="search"
              placeholder="Cari kode atau nama lapangan…"
              @input="page = 1" /></label><label
            >Urutan<select v-model="filters.sort">
              <option value="desc">Terbaru</option>
              <option value="asc">Terlama</option>
            </select></label><label
            >Per halaman<select v-model.number="pageSize" @change="page = 1">
              <option :value="10">10 data</option>
              <option :value="5">5 data</option>
            </select></label
          >
        </div>
        <section class="admin-panel admin-table-panel">
          <div class="admin-panel-heading">
            <div>
              <h2>Riwayat booking</h2>
              <p>{{ filtered.length }} booking sesuai filter</p>
            </div>
          </div>
          <div class="admin-table-wrap">
            <table class="admin-table user-booking-table">
              <thead>
                <tr>
                  <th>Kode booking</th>
                  <th>Lapangan</th>
                  <th>Jadwal</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="booking in visible" :key="booking.id">
                  <td>
                    <strong>{{ booking.kode_booking }}</strong>
                  </td>
                  <td>
                    <strong>{{ booking.lapangan_nama }}</strong><small>{{ booking.jenis_lapangan }}</small>
                  </td>
                  <td>
                    {{ formatPenyewaDate(String(booking.tanggal))
                    }}<small
                      >{{ String(booking.jam_mulai).slice(0, 5) }}–{{ String(booking.jam_selesai).slice(0, 5) }}</small
                    >
                  </td>
                  <td>{{ formatPenyewaMoney(booking.total_biaya) }}</td>
                  <td>
                    <span class="user-status" :class="`status-${booking.status}`">{{
                      statusLabel(booking.status)
                    }}</span>
                  </td>
                  <td>
                    <div class="user-row-actions">
                      <RouterLink :to="`/penyewa/booking/${booking.id}`">Detail</RouterLink><RouterLink :to="`/penyewa/booking/${booking.id}/bukti`">Bukti</RouterLink>
                    </div>
                  </td>
                </tr>
                <tr v-if="!loading && !visible.length">
                  <td colspan="6" class="admin-table-empty">
                    {{ bookings.length ? 'Tidak ada booking yang sesuai filter.' : 'Belum ada riwayat booking.' }}
                  </td>
                </tr>
                <tr v-if="loading">
                  <td colspan="6" class="admin-table-empty">Memuat riwayat…</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="admin-pagination">
            <span
              >{{ filtered.length ? (page - 1) * pageSize + 1 : 0 }}–{{
                Math.min(page * pageSize, filtered.length)
              }}
              dari {{ filtered.length }} booking</span
            >
            <div>
              <button type="button" :disabled="page <= 1" @click="page--">‹</button><button
                v-for="n in pages"
                :key="n"
                type="button"
                :class="{ 'is-current': page === n }"
                @click="page = n"
              >
                {{ n }}</button><button type="button" :disabled="page >= pages" @click="page++">›</button>
            </div>
          </div>
          <p class="user-help-text">Pembatalan hanya tersedia selama booking menunggu pembayaran.</p>
        </section>
        <footer class="admin-page-footer">STRYNA Â· Riwayat booking</footer>
      </div>
    </main>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Plus, RefreshCw, Search } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import PenyewaSidebar from './PenyewaSidebar.vue'
import {
  formatPenyewaDate,
  formatPenyewaMoney,
  getPenyewaBookings,
  getPenyewaError,
  getPenyewaProfile,
  type PenyewaBooking,
  type PenyewaProfile,
} from '../services/penyewaService'
const router = useRouter(),
  profile = ref<PenyewaProfile | null>(null),
  bookings = ref<PenyewaBooking[]>([]),
  loading = ref(true),
  error = ref(''),
  page = ref(1),
  pageSize = ref(10)
const filters = reactive({ search: '', status: 'semua', sort: 'desc' })
const counts = computed(() => ({
  semua: bookings.value.length,
  menunggu_pembayaran: bookings.value.filter((item) => item.status === 'menunggu_pembayaran').length,
  dibayar: bookings.value.filter((item) => item.status === 'dibayar').length,
  selesai: bookings.value.filter((item) => item.status === 'selesai').length,
  dibatalkan: bookings.value.filter((item) => item.status === 'dibatalkan').length,
}))
const filtered = computed(() => {
  const term = filters.search.trim().toLowerCase()
  return bookings.value
    .filter(
      (item) =>
        (filters.status === 'semua' || item.status === filters.status) &&
        (!term || `${item.kode_booking} ${item.lapangan_nama} ${item.jenis_lapangan}`.toLowerCase().includes(term)),
    )
    .sort((a, b) =>
      filters.sort === 'asc'
        ? String(a.tanggal).localeCompare(String(b.tanggal))
        : String(b.tanggal).localeCompare(String(a.tanggal)),
    )
})
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize.value)))
const visible = computed(() => filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))
const tabs = [
  { key: 'semua', label: 'Semua' },
  { key: 'menunggu_pembayaran', label: 'Menunggu' },
  { key: 'dibayar', label: 'Dikonfirmasi' },
  { key: 'selesai', label: 'Selesai' },
  { key: 'dibatalkan', label: 'Dibatalkan' },
]
function statusLabel(value: string) {
  return (
    (
      {
        menunggu_pembayaran: 'Menunggu pembayaran',
        dibayar: 'Dikonfirmasi',
        selesai: 'Selesai',
        dibatalkan: 'Dibatalkan',
      } as Record<string, string>
    )[value] || value
  )
}
function setStatus(status: string) {
  filters.status = status
  page.value = 1
}
function countFor(key: string) {
  return counts.value[key as keyof typeof counts.value]
}
async function load() {
  loading.value = true
  error.value = ''
  try {
    ;[bookings.value, profile.value] = await Promise.all([getPenyewaBookings(), getPenyewaProfile()])
    page.value = Math.min(page.value, pages.value)
  } catch (cause) {
    error.value = getPenyewaError(cause)
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>
<style src="../../assets/css/user.css"></style>
