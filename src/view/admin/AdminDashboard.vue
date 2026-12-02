<template>
  <div class="admin-shell">
    <AdminSidebar />
    <main class="admin-main">
      <header class="admin-topbar">
        <div class="admin-breadcrumb">Admin <span>/</span> Dashboard</div>
        <div class="admin-profile">
          <strong class="admin-profile-name">{{ adminName }}</strong>
          <span>Admin</span>
        </div>
      </header>

      <div class="admin-content dashboard-page">
        <div class="admin-page-heading">
          <div>
            <h1>Dashboard</h1>
            <p>{{ greeting }}, {{ adminName.split(' ')[0] }}. Pantau lapangan, booking, dan pendapatan STRYNA.</p>
          </div>
          <button class="admin-month" type="button" @click="loadDashboard" :disabled="loading">
            <RefreshCw :size="15" :class="{ spinning: loading }" /> Muat ulang
          </button>
        </div>

        <div v-if="errorMessage" class="admin-alert" role="alert">
          <span>{{ errorMessage }}</span>
          <button type="button" @click="loadDashboard">Coba lagi</button>
        </div>

        <div class="admin-stat-grid dashboard-stats">
          <article
            v-for="stat in stats"
            :key="stat.label"
            class="admin-stat-card dashboard-stat"
            :class="`tone-${stat.tone}`"
          >
            <span class="dashboard-stat-icon"><component :is="stat.icon" :size="19" /></span>
            <span class="dashboard-stat-label">{{ stat.label }}</span>
            <strong>{{ stat.value }}</strong>
            <small>{{ stat.note }}</small>
          </article>
        </div>

        <section class="admin-chart-grid dashboard-charts">
          <article class="admin-panel revenue-panel dashboard-chart-card">
            <div class="admin-panel-heading">
              <div>
                <h2>{{ periodTitle }}</h2>
                <p>{{ rangeLabel }} · total {{ rupiah.format(periodTotal) }}</p>
              </div>
              <div class="dashboard-period-tabs" aria-label="Periode pendapatan">
                <button
                  v-for="option in periodOptions"
                  :key="option.value"
                  type="button"
                  :class="{ 'is-active': periode === option.value }"
                  :disabled="loading"
                  @click="periode = option.value"
                >
                  {{ option.label }}
                </button>
              </div>
            </div>
            <div v-if="!loading && !errorMessage && periodTotal === 0" class="admin-empty-chart">
              Belum ada pendapatan pada {{ periodWord }}.
            </div>
            <div v-else-if="loading || errorMessage" class="admin-empty-chart">
              {{ loading ? 'Memuat data…' : 'Data belum dapat dimuat.' }}
            </div>
            <div
              v-else
              class="admin-bar-chart dashboard-bar-chart"
              :class="`is-${periode}`"
              :style="{ gridTemplateColumns: `repeat(${chartBuckets.length}, minmax(0, 1fr))` }"
              :aria-label="`Grafik pendapatan ${periodWord}`"
            >
              <div
                v-for="row in chartBuckets"
                :key="row.key"
                class="admin-bar-column"
                :class="{ 'is-today': row.isToday }"
              >
                <strong>{{ chartAmount(row.amount) }}</strong>
                <div class="admin-bar-track">
                  <span :style="{ height: `${row.height}%` }" :class="{ 'is-today': row.isToday }"></span>
                </div>
                <small>{{ row.label }} {{ row.detail }}</small>
              </div>
            </div>
          </article>

          <article class="admin-panel field-revenue-panel dashboard-ranking-card">
            <div class="admin-panel-heading">
              <div>
                <h2>Pendapatan per lapangan</h2>
                <p>{{ rangeLabel }}</p>
              </div>
            </div>
            <p v-if="!loading && !errorMessage && !fieldRevenue.length" class="admin-empty-list">
              Belum ada pendapatan.
            </p>
            <p v-else-if="loading" class="admin-loading-line">Memuat data…</p>
            <p v-else-if="errorMessage" class="admin-empty-list">Data belum dapat dimuat.</p>
            <div v-for="item in fieldRevenue" :key="item.name" class="field-revenue-item dashboard-rank-item">
              <div>
                <span class="dashboard-rank-number">{{ pad(item.rank) }}</span>
                <span class="dashboard-rank-name">{{ item.name }}</span>
                <strong>{{ rupiah.format(item.amount) }}</strong>
              </div>
              <div class="field-revenue-track"><i :style="{ width: `${item.width}%` }"></i></div>
            </div>
          </article>
        </section>

        <footer class="admin-page-footer">STRYNA Admin · Ringkasan langsung dari database</footer>
      </div>
    </main>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Building2, ChartColumn, CircleCheck, RefreshCw, Users } from 'lucide-vue-next'
import AdminSidebar from './AdminSidebar.vue'
import { getAdminApiError, getAdminDashboardData, type AdminDashboardData } from '../services/adminService'

type Periode = 'minggu' | 'bulan' | 'tahun'

const data = ref<AdminDashboardData | null>(null)
const periode = ref<Periode>('minggu')
const loading = ref(true)
const errorMessage = ref('')

const now = new Date()
const pad = (value: number) => String(value).padStart(2, '0')
const toKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const dateRange = computed(() => {
  if (periode.value === 'tahun') {
    return {
      start: `${now.getFullYear()}-01-01`,
      end: `${now.getFullYear()}-12-31`,
    }
  }
  if (periode.value === 'bulan') {
    return {
      start: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`,
      end: toKey(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
    }
  }
  const senin = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  senin.setDate(senin.getDate() - ((senin.getDay() + 6) % 7))
  const minggu = new Date(senin)
  minggu.setDate(senin.getDate() + 6)
  return { start: toKey(senin), end: toKey(minggu) }
})
const periodOptions: { value: Periode; label: string }[] = [
  { value: 'minggu', label: 'Mingguan' },
  { value: 'bulan', label: 'Bulanan' },
  { value: 'tahun', label: 'Tahunan' },
]
const periodWord = computed(() => ({ minggu: 'minggu ini', bulan: 'bulan ini', tahun: 'tahun ini' })[periode.value])
const periodTitle = computed(() => ({ minggu: 'Pendapatan mingguan', bulan: 'Pendapatan bulanan', tahun: 'Pendapatan tahunan' })[periode.value])
const rangeLabel = computed(() => {
  const format = (value: string) =>
    new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${value}T00:00:00`))
  return `${format(dateRange.value.start)} — ${format(dateRange.value.end)}`
})
const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

const adminName = computed(() => {
  try {
    return JSON.parse(localStorage.getItem('stryna_user') || '{}').nama || 'Admin'
  } catch {
    return 'Admin'
  }
})
const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 11) return 'Selamat pagi'
  if (hour < 15) return 'Selamat siang'
  if (hour < 18) return 'Selamat sore'
  return 'Selamat malam'
})
const activeFields = computed(() => data.value?.fields.filter((field) => field.status === 'aktif').length ?? 0)
const activeUsers = computed(() => data.value?.users.filter((user) => user.is_active).length ?? 0)

const chartBuckets = computed(() => {
  const buckets =
    periode.value === 'minggu'
      ? Array.from({ length: 7 }, (_, index) => {
          const date = new Date(`${dateRange.value.start}T00:00:00`)
          date.setDate(date.getDate() + index)
          return {
            key: toKey(date),
            label: new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(date),
            detail: String(date.getDate()),
          }
        })
      : periode.value === 'bulan'
        ? Array.from({ length: 5 }, (_, index) => ({
            key: `minggu-${index + 1}`,
            label: `Minggu ${index + 1}`,
            detail: `${index * 7 + 1}–${Math.min((index + 1) * 7, new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate())}`,
          }))
        : Array.from({ length: 12 }, (_, index) => ({
            key: `bulan-${index + 1}`,
            label: new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(new Date(now.getFullYear(), index, 1)),
            detail: '',
          }))

  const rows = buckets.map((bucket) => ({ ...bucket, amount: 0 }))
  const byKey = new Map(rows.map((row) => [row.key, row]))
  for (const entry of data.value?.revenueEntries ?? []) {
    const tanggal = String(entry.tanggal)
    let key: string
    if (periode.value === 'minggu') key = tanggal.slice(0, 10)
    else if (periode.value === 'bulan') key = `minggu-${Math.min(4, Math.floor((Number(tanggal.slice(8, 10)) - 1) / 7)) + 1}`
    else key = `bulan-${Number(tanggal.slice(5, 7))}`
    const row = byKey.get(key)
    if (row) row.amount += Number(entry.total_biaya) || 0
  }
  const max = Math.max(...rows.map((row) => row.amount), 0)
  const todayKey = toKey(now)
  return rows.map((row) => ({
    ...row,
    height: max ? Math.max(row.amount ? 8 : 0, (row.amount / max) * 100) : 0,
    isToday: periode.value === 'minggu' && row.key === todayKey,
  }))
})
const periodTotal = computed(() => chartBuckets.value.reduce((sum, row) => sum + row.amount, 0))
function chartAmount(amount: number) {
  if (!amount) return ''
  if (periode.value !== 'tahun') return rupiah.format(amount)
  if (amount >= 1_000_000) return `Rp ${(amount / 1_000_000).toFixed(1).replace('.', ',')}jt`
  return `Rp ${Math.round(amount / 1000)}rb`
}
const fieldRevenue = computed(() => {
  const totals = new Map<string, number>()
  for (const entry of data.value?.revenueEntries ?? []) {
    totals.set(entry.nama_lapangan, (totals.get(entry.nama_lapangan) ?? 0) + Number(entry.total_biaya))
  }
  const rows = [...totals.entries()]
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 4)
  const max = rows[0]?.amount || 1
  return rows.map((row, index) => ({ ...row, width: Math.max(10, (row.amount / max) * 100), rank: index + 1 }))
})

const stats = computed(() => [
  {
    label: `Pendapatan ${periodWord.value}`,
    value: loading.value || !data.value ? '—' : rupiah.format(periodTotal.value),
    note: 'Booking dibayar & selesai',
    icon: ChartColumn,
    tone: 'plum',
  },
  {
    label: `Booking ${periodWord.value}`,
    value: loading.value || !data.value ? '—' : String(data.value.revenue.jumlah_transaksi),
    note: 'Transaksi terverifikasi',
    icon: CircleCheck,
    tone: 'rose',
  },
  {
    label: 'Lapangan aktif',
    value: loading.value || !data.value ? '—' : `${activeFields.value} / ${data.value.fields.length}`,
    note: 'Siap digunakan',
    icon: Building2,
    tone: 'amber',
  },
  {
    label: 'Pengguna aktif',
    value: loading.value || !data.value ? '—' : `${activeUsers.value} / ${data.value.users.length}`,
    note: 'Penyewa & petugas',
    icon: Users,
    tone: 'blue',
  },
])

async function loadDashboard() {
  loading.value = true
  errorMessage.value = ''
  try {
    data.value = await getAdminDashboardData(dateRange.value.start, dateRange.value.end)
  } catch (error) {
    errorMessage.value = getAdminApiError(error)
  } finally {
    loading.value = false
  }
}

watch(periode, loadDashboard)
onMounted(loadDashboard)
</script>
<style src="../../assets/css/admin.css"></style>
<style scoped>
.dashboard-stats {
  gap: 14px;
}
.dashboard-stat {
  position: relative;
  min-height: 124px;
  padding: 16px;
  gap: 3px;
  border-radius: 12px;
}
.dashboard-stat::after {
  content: '';
  position: absolute;
  inset: auto 16px 0;
  height: 3px;
  border-radius: 3px 3px 0 0;
  background: var(--stat-accent, var(--admin-mauve));
}
.dashboard-stat-icon {
  width: 34px;
  height: 34px;
  margin-bottom: 8px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  background: var(--stat-soft, #f8eef3);
  color: var(--stat-accent, var(--admin-mauve));
}
.dashboard-stat-label {
  color: var(--admin-muted);
  font-size: var(--fs-sm);
}
.dashboard-stat strong {
  margin-top: 2px;
  font-size: 21px;
  letter-spacing: -0.02em;
}
.dashboard-stat small {
  margin-top: 2px;
}
.tone-plum {
  --stat-accent: #a06a83;
  --stat-soft: #f8eef3;
}
.tone-rose {
  --stat-accent: #c46c88;
  --stat-soft: #fdf0f4;
}
.tone-amber {
  --stat-accent: #c08a3e;
  --stat-soft: #fdf5e8;
}
.tone-blue {
  --stat-accent: #5c89b8;
  --stat-soft: #edf4fb;
}
.dashboard-charts {
  margin-top: 16px;
}
.dashboard-chart-card,
.dashboard-ranking-card {
  border-radius: 12px;
}
.dashboard-bar-chart {
  min-height: 170px;
  align-items: end;
}
.dashboard-bar-chart .admin-bar-column {
  grid-template-rows: 20px 1fr 20px;
}
.dashboard-bar-chart .admin-bar-track {
  border-radius: 6px 6px 0 0;
  background: #f2edf1;
}
.dashboard-bar-chart .admin-bar-track span {
  border-radius: 6px 6px 0 0;
  background: linear-gradient(180deg, #d9b9ca, #b58aa3);
}
.dashboard-bar-chart .admin-bar-track span.is-today {
  background: linear-gradient(180deg, #9c6681, #6d3b58);
}
.dashboard-bar-chart .admin-bar-column.is-today small {
  color: var(--admin-mauve);
  font-weight: var(--fw-semibold);
}
.dashboard-bar-chart strong,
.dashboard-bar-chart small {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dashboard-bar-chart.is-bulanan {
  gap: 8px;
}
.dashboard-bar-chart.is-tahunan {
  gap: 5px;
  padding: 0 2px;
}
.dashboard-bar-chart.is-tahunan .admin-bar-column {
  grid-template-rows: 16px 1fr 18px;
}
.dashboard-bar-chart.is-tahunan strong,
.dashboard-bar-chart.is-tahunan small {
  font-size: var(--fs-xs);
}
.dashboard-rank-item {
  margin: 14px 0 18px;
}
.dashboard-rank-item > div:first-child {
  display: flex;
  align-items: center;
  gap: 8px;
}
.dashboard-rank-number {
  width: 20px;
  height: 20px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 6px;
  background: #f3ecf0;
  color: var(--admin-mauve);
  font-size: var(--fs-xs);
  font-weight: var(--fw-bold);
}
.dashboard-rank-name {
  flex: 1;
}
.dashboard-ranking-card .field-revenue-track {
  height: 6px;
}
.dashboard-ranking-card .field-revenue-track i {
  background: linear-gradient(90deg, #b58aa3, #8c5574);
}

.dashboard-period-tabs {
  display: flex;
  gap: 5px;
  padding: 3px;
  border: 1px solid var(--admin-line);
  border-radius: 8px;
  background: #faf7f9;
}
.dashboard-period-tabs button {
  padding: 6px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--admin-muted);
  font-family: var(--font-sans);
  font-size: var(--fs-sm);
  font-weight: var(--fw-medium);
  cursor: pointer;
}
.dashboard-period-tabs button:hover:not(:disabled):not(.is-active) {
  color: var(--admin-mauve);
}
.dashboard-period-tabs button.is-active {
  background: #fff;
  color: var(--admin-mauve);
  box-shadow: 0 1px 3px rgba(46, 23, 39, 0.12);
}

@media (max-width: 720px) {
  .admin-panel-heading {
    align-items: flex-start;
    flex-wrap: wrap;
  }
}
</style>
