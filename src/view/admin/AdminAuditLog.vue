<template>
  <div class="admin-shell">
    <AdminSidebar />
    <main class="admin-main">
      <header class="admin-topbar">
        <div class="admin-breadcrumb">Admin <span>/</span> Audit log</div>
        <div class="admin-profile">
          <strong class="admin-profile-name">{{ adminName }}</strong><span>Admin</span>
        </div>
      </header>
      <div class="admin-content">
        <div class="admin-page-heading">
          <div>
            <h1>Audit log</h1>
            <p>Telusuri aktivitas penting dari seluruh pengguna.</p>
          </div>
          <button class="admin-month" type="button" @click="load(page)" :disabled="loading">
            <RefreshCw :size="14" :class="{ spinning: loading }" /> Muat ulang
          </button>
        </div>
        <div v-if="error" class="admin-alert" role="alert">{{ error }}</div>

        <form class="admin-panel audit-filter-form" @submit.prevent="load(1)">
          <label class="admin-search"><Search :size="14" /><input
              v-model="filters.search"
              type="search"
              placeholder="Cari pengguna atau detail aktivitas…"
          /></label>
          <label
            >Aktivitas<select v-model="filters.aksi">
              <option value="">Semua aktivitas</option>
              <option v-for="action in actions" :key="action" :value="action">{{ actionLabel(action) }}</option>
            </select></label
          >
          <label>Rentang tanggal<input v-model="filters.tanggal_mulai" type="date" aria-label="Tanggal mulai" /></label>
          <label>Sampai<input v-model="filters.tanggal_selesai" type="date" aria-label="Tanggal selesai" /></label>
          <label
            >Urutkan<select v-model="filters.urutan">
              <option value="desc">Terbaru</option>
              <option value="asc">Terlama</option>
            </select></label
          >
          <button class="admin-primary-button" type="submit">Terapkan</button>
        </form>

        <section class="admin-panel admin-table-panel audit-results">
          <div class="admin-table-wrap">
            <table class="admin-table audit-table">
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Pengguna</th>
                  <th>Aksi</th>
                  <th>Referensi / detail</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="entry in rows" :key="entry.id">
                  <td>{{ formatDate(entry.waktu) }}</td>
                  <td>
                    <strong>{{ entry.nama_user || 'Sistem' }}</strong><small v-if="entry.username">{{ entry.username }}</small>
                  </td>
                  <td>
                    <span class="audit-action-badge" :class="actionClass(entry.aksi)">{{
                      actionLabel(entry.aksi)
                    }}</span>
                  </td>
                  <td>
                    <strong v-if="entry.kode_booking">{{ entry.kode_booking }} · </strong>{{ entry.detail || '—' }}
                  </td>
                </tr>
                <tr v-if="!loading && !rows.length">
                  <td colspan="4" class="admin-table-empty">Tidak ada aktivitas yang cocok.</td>
                </tr>
                <tr v-if="loading">
                  <td colspan="4" class="admin-table-empty">Memuat audit log…</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="admin-pagination">
            <span
              >{{ pagination.total ? (page - 1) * pagination.limit + 1 : 0 }}–{{
                Math.min(page * pagination.limit, pagination.total)
              }}
              dari {{ pagination.total }} aktivitas</span
            >
            <div>
              <button type="button" :disabled="page <= 1 || loading" @click="load(page - 1)">‹</button><button
                v-for="number in pageNumbers()"
                :key="number"
                type="button"
                :class="{ 'is-current': number === page }"
                :disabled="loading"
                @click="load(number)"
              >
                {{ number }}</button><button type="button" :disabled="page >= pagination.total_pages || loading" @click="load(page + 1)">
                ›
              </button>
            </div>
          </div>
        </section>
        <footer class="admin-page-footer">STRYNA Admin · Catatan aktivitas sistem</footer>
      </div>
    </main>
  </div>
</template>
<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { RefreshCw, Search } from 'lucide-vue-next'
import AdminSidebar from './AdminSidebar.vue'
import {
  getAdminApiError,
  getAdminAuditLogs,
  type AdminAuditEntry,
  type AdminAuditPage,
} from '../services/adminService'

const rows = ref<AdminAuditEntry[]>([])
const actions = ref<string[]>([])
const pagination = ref<AdminAuditPage['pagination']>({ page: 1, limit: 10, total: 0, total_pages: 0 })
const loading = ref(true)
const error = ref('')
const page = ref(1)
const filters = reactive({
  search: '',
  aksi: '',
  tanggal_mulai: '',
  tanggal_selesai: '',
  urutan: 'desc' as 'asc' | 'desc',
})
const adminName = (() => {
  try {
    return JSON.parse(localStorage.getItem('stryna_user') || '{}').nama || 'Admin'
  } catch {
    return 'Admin'
  }
})()
const pageNumbers = () => {
  const maxPage = pagination.value.total_pages
  if (!maxPage) return []
  const from = Math.max(1, Math.min(page.value - 4, maxPage - 9))
  const to = Math.min(maxPage, from + 9)
  return Array.from({ length: to - from + 1 }, (_, i) => from + i)
}

async function load(targetPage = 1) {
  if (filters.tanggal_mulai && filters.tanggal_selesai && filters.tanggal_mulai > filters.tanggal_selesai) {
    error.value = 'Tanggal mulai harus sebelum atau sama dengan tanggal selesai.'
    return
  }
  page.value = targetPage
  loading.value = true
  error.value = ''
  try {
    const result = await getAdminAuditLogs({ ...filters, page: page.value, limit: 10 })
    rows.value = result.data
    pagination.value = result.pagination
    actions.value = result.filters.actions
    if (pagination.value.total_pages && page.value > pagination.value.total_pages)
      await load(pagination.value.total_pages)
  } catch (cause) {
    error.value = getAdminApiError(cause)
  } finally {
    loading.value = false
  }
}

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function actionLabel(action: string) {
  if (action === 'LOGIN') return 'Login'
  if (action === 'REGISTER') return 'Register'
  return action
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function actionClass(action: string) {
  if (action.includes('LOGIN')) return 'audit-login'
  if (action.includes('HAPUS') || action.includes('DELETE') || action.includes('BATAL')) return 'audit-delete'
  if (action.includes('TAMBAH') || action.includes('CREATE') || action.includes('REGISTER')) return 'audit-create'
  return 'audit-update'
}

onMounted(() => load())
</script>
<style src="../../assets/css/admin.css"></style>
