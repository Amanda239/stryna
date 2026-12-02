<template>
  <div class="admin-shell">
    <AdminSidebar />
    <main class="admin-main">
      <header class="admin-topbar">
        <div class="admin-breadcrumb">Admin <span>/</span> Rekap pendapatan</div>
        <div class="admin-profile">
          <strong class="admin-profile-name">{{ adminName }}</strong><span>Admin</span>
        </div>
      </header>
      <div class="admin-content">
        <div class="admin-page-heading">
          <div>
            <h1>Rekap pendapatan</h1>
            <p>Pantau pendapatan setiap lapangan pada periode pilihan.</p>
          </div>
          <button class="admin-primary-button" type="button" :disabled="exporting || loading" @click="exportReport">
            <Download :size="14" /> {{ exporting ? 'Menyiapkan…' : 'Ekspor Excel' }}
          </button>
        </div>
        <div v-if="error" class="admin-alert" role="alert">{{ error }}</div>

        <form class="admin-panel revenue-filter-form" @submit.prevent="loadReport">
          <label>Tanggal mulai<input v-model="form.start" type="date" required /></label>
          <label>Tanggal selesai<input v-model="form.end" type="date" :min="form.start" required /></label>
          <label
            >Lapangan<select v-model="form.fieldId">
              <option value="">Semua lapangan</option>
              <option v-for="field in fields" :key="field.id" :value="String(field.id)">{{ field.nama }}</option>
            </select></label
          >
          <button class="admin-primary-button" type="submit" :disabled="loading">
            <RefreshCw :size="14" :class="{ spinning: loading }" /> Terapkan
          </button>
        </form>

        <div class="admin-stat-grid revenue-stat-grid">
          <article class="admin-stat-card revenue-highlight">
            <span>Total pendapatan</span><strong>{{ loading ? '—' : rupiah.format(totalRevenue) }}</strong><small>Transaksi dibayar dan selesai</small>
          </article>
          <article class="admin-stat-card">
            <span>Booking terbayar</span><strong>{{ loading ? '—' : totalBookings }}</strong><small>Pada rentang tanggal pilihan</small>
          </article>
          <article class="admin-stat-card">
            <span>Total lapangan</span><strong>{{ loading ? '—' : perField.length }}</strong><small>Semua lapangan di database</small>
          </article>
        </div>

        <section class="admin-panel admin-table-panel revenue-results">
          <div class="admin-panel-heading">
            <div>
              <h2>Pendapatan per lapangan</h2>
              <p>{{ form.start }} — {{ form.end }}</p>
            </div>
          </div>
          <div class="admin-table-wrap">
            <table class="admin-table revenue-table">
              <thead>
                <tr>
                  <th>Lapangan</th>
                  <th>Jenis</th>
                  <th>Booking terbayar</th>
                  <th>Pendapatan</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in perField" :key="row.name">
                  <td>
                    <strong>{{ row.name }}</strong>
                  </td>
                  <td>{{ row.type }}</td>
                  <td>{{ row.bookings }}</td>
                  <td>
                    <strong>{{ rupiah.format(row.total) }}</strong>
                  </td>
                </tr>
                <tr v-if="!loading && perField.length === 0">
                  <td colspan="4" class="admin-table-empty">Belum ada pendapatan pada periode ini.</td>
                </tr>
                <tr v-if="loading">
                  <td colspan="4" class="admin-table-empty">Memuat rekap pendapatan…</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
        <footer class="admin-page-footer">
          STRYNA Admin · Rekap berasal dari transaksi yang sudah dibayar atau selesai.
        </footer>
      </div>
    </main>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Download, RefreshCw } from 'lucide-vue-next'
import AdminSidebar from './AdminSidebar.vue'
import {
  exportAdminRevenueReport,
  getAdminApiError,
  getAdminFields,
  getAdminRevenueReport,
  type AdminField,
  type RevenueEntry,
  type RevenuePerField,
} from '../services/adminService'

const now = new Date()
const pad = (value: number) => String(value).padStart(2, '0')
const dateToday = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
const form = ref({ start: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`, end: dateToday, fieldId: '' })
const fields = ref<AdminField[]>([])
const entries = ref<RevenueEntry[]>([])
const summaryPerField = ref<RevenuePerField[]>([])
const totalRevenue = ref(0)
const totalBookings = ref(0)
const loading = ref(false)
const exporting = ref(false)
const error = ref('')
const adminName = (() => {
  try {
    return JSON.parse(localStorage.getItem('stryna_user') || '{}').nama || 'Admin'
  } catch {
    return 'Admin'
  }
})()
const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })

const perField = computed(() => {
  if (summaryPerField.value.length) {
    return summaryPerField.value.map((row) => ({
      name: row.nama_lapangan,
      type: row.jenis_lapangan || '—',
      bookings: Number(row.jumlah_transaksi) || 0,
      total: Number(row.total_pendapatan) || 0,
    }))
  }

  const groups = new Map<string, { name: string; type: string; bookings: number; total: number }>()
  for (const entry of entries.value) {
    const current = groups.get(entry.nama_lapangan) || {
      name: entry.nama_lapangan,
      type: entry.jenis_lapangan || '—',
      bookings: 0,
      total: 0,
    }
    current.bookings += 1
    current.total += Number(entry.total_biaya) || 0
    groups.set(entry.nama_lapangan, current)
  }
  return [...groups.values()].sort((a, b) => b.total - a.total)
})

function validDateRange() {
  if (!form.value.start || !form.value.end || form.value.start > form.value.end) {
    error.value = 'Pilih rentang tanggal yang valid.'
    return false
  }
  return true
}

async function loadReport() {
  error.value = ''
  if (!validDateRange()) return
  loading.value = true
  try {
    const result = await getAdminRevenueReport(form.value.start, form.value.end, form.value.fieldId)
    entries.value = result.data
    summaryPerField.value = result.ringkasan.per_lapangan ?? []
    totalRevenue.value = Number(result.ringkasan.total_pendapatan) || 0
    totalBookings.value = Number(result.ringkasan.jumlah_transaksi) || 0
  } catch (cause) {
    error.value = getAdminApiError(cause)
  } finally {
    loading.value = false
  }
}

async function exportReport() {
  error.value = ''
  if (!validDateRange()) return
  exporting.value = true
  try {
    const file = await exportAdminRevenueReport(form.value.start, form.value.end, form.value.fieldId)
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = `rekap-pendapatan-${form.value.start}-${form.value.end}.xlsx`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch (cause) {
    error.value = getAdminApiError(cause)
  } finally {
    exporting.value = false
  }
}

onMounted(async () => {
  try {
    fields.value = await getAdminFields()
  } catch (cause) {
    error.value = getAdminApiError(cause)
  }
  await loadReport()
})
</script>
<style src="../../assets/css/admin.css"></style>
