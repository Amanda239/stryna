<template>
  <div class="admin-shell">
    <AdminSidebar />
    <main class="admin-main">
      <header class="admin-topbar">
        <div class="admin-breadcrumb">Admin <span>/</span> Data lapangan</div>
        <div class="admin-profile">
          <strong class="admin-profile-name">{{ adminName }}</strong><span>Admin</span>
        </div>
      </header>
      <div class="admin-content">
        <div class="admin-page-heading">
          <div>
            <h1>Data lapangan</h1>
            <p>Kelola fasilitas dan ketersediaan setiap lapangan.</p>
          </div>
          <div class="admin-heading-actions">
            <button class="admin-month" type="button" @click="load" :disabled="loading">
              <RefreshCw :size="14" /> Muat ulang</button><button class="admin-primary-button" type="button" @click="openForm()">
              <Plus :size="14" /> Tambah lapangan
            </button>
          </div>
        </div>
        <div v-if="error" class="admin-alert" role="alert">{{ error }}</div>

        <section class="admin-panel field-filter-panel">
          <label class="admin-search"><Search :size="14" /><input v-model="search" type="search" placeholder="Cari nama lapangan…"
          /></label>
          <label class="admin-select-label"
            >Jenis<select v-model="typeFilter">
              <option value="semua">Semua jenis</option>
              <option v-for="type in types" :key="type" :value="type">{{ type }}</option>
            </select></label
          >
          <label class="admin-select-label"
            >Status<select v-model="statusFilter">
              <option value="semua">Semua status</option>
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select></label
          >
        </section>

        <section v-if="!loading && fields.length === 0" class="admin-panel admin-empty-page">
          Belum ada data lapangan.
        </section>
        <section v-else-if="!loading && filteredFields.length === 0" class="admin-panel admin-empty-page">
          Tidak ada lapangan yang cocok dengan filter.
        </section>
        <section v-else class="admin-field-cards">
          <article v-for="field in filteredFields" :key="field.id" class="admin-field-card">
            <img v-if="field.gambar" :src="imageUrl(field.gambar)" :alt="field.nama" />
            <div v-else class="admin-field-card-image"></div>
            <div class="admin-field-card-body">
              <span class="admin-status" :class="field.status === 'aktif' ? 'is-active' : 'is-inactive'">{{
                field.status
              }}</span>
              <h2>{{ field.nama }}</h2>
              <p>
                {{ field.jenis_nama }}<span v-if="field.deskripsi"> · {{ field.deskripsi }}</span>
              </p>
              <small
                >{{ String(field.jam_buka || '').slice(0, 5) }}–{{ String(field.jam_tutup || '').slice(0, 5)
                }}<span v-if="field.jam_mulai_lampu">
                  · Lampu {{ String(field.jam_mulai_lampu).slice(0, 5) }}</span></small
              >
              <div class="admin-field-card-actions">
                <button type="button" @click="openForm(field)"><Pencil :size="13" /> Edit</button><button type="button" class="is-danger" @click="remove(field)"><Trash2 :size="13" /> Hapus</button>
              </div>
            </div>
          </article>
        </section>
        <div v-if="loading" class="admin-panel admin-empty-page">Memuat data lapangan…</div>
        <footer class="admin-page-footer">STRYNA Admin · Data lapangan</footer>
      </div>
    </main>
    <AdminFieldForm
      v-if="formOpen"
      :key="modalFieldId || 'new'"
      :field-id="modalFieldId"
      @close="formOpen = false"
      @saved="load"
    />
    <AdminModal
      v-if="pendingDelete"
      title="Hapus lapangan?"
      description="Tindakan ini tidak dapat dibatalkan."
      @close="pendingDelete = null"><p class="admin-confirm-copy">
        Yakin ingin menghapus <strong>{{ pendingDelete.nama }}</strong
        >?
      </p>
      <div class="modal-actions">
        <button class="admin-secondary-button" type="button" @click="pendingDelete = null">Batal</button><button class="admin-primary-button is-danger-button" type="button" @click="confirmDelete">
          Hapus lapangan
        </button>
      </div></AdminModal
    >
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Plus, RefreshCw, Search, Pencil, Trash2 } from 'lucide-vue-next'
import AdminSidebar from './AdminSidebar.vue'
import AdminModal from './AdminModal.vue'
import AdminFieldForm from './AdminFieldForm.vue'
import { deleteAdminField, getAdminApiError, getAdminFields, type AdminField } from '../services/adminService'

const fields = ref<AdminField[]>([])
const loading = ref(true)
const error = ref('')
const formOpen = ref(false)
const modalFieldId = ref<number | null>(null)
const pendingDelete = ref<AdminField | null>(null)
const search = ref('')
const typeFilter = ref('semua')
const statusFilter = ref('semua')
const adminName = (() => {
  try {
    return JSON.parse(localStorage.getItem('stryna_user') || '{}').nama || 'Admin'
  } catch {
    return 'Admin'
  }
})()
const types = computed(() => [...new Set(fields.value.map((field) => field.jenis_nama))].sort())
const filteredFields = computed(() =>
  fields.value.filter((field) => {
    const keyword = search.value.trim().toLowerCase()
    return (
      (!keyword || `${field.nama} ${field.jenis_nama}`.toLowerCase().includes(keyword)) &&
      (typeFilter.value === 'semua' || field.jenis_nama === typeFilter.value) &&
      (statusFilter.value === 'semua' || field.status === statusFilter.value)
    )
  }),
)

async function load() {
  loading.value = true
  error.value = ''
  try {
    fields.value = await getAdminFields()
  } catch (cause) {
    error.value = getAdminApiError(cause)
  } finally {
    loading.value = false
  }
}

function imageUrl(path: string | null) {
  if (!path) return ''
  return /^https?:\/\//i.test(path) ? path : `/uploads/${path.replace(/^\/+/, '')}`
}

function openForm(field?: AdminField) {
  modalFieldId.value = field?.id ?? null
  formOpen.value = true
}
function remove(field: AdminField) {
  pendingDelete.value = field
}
async function confirmDelete() {
  const field = pendingDelete.value
  if (!field) return
  try {
    await deleteAdminField(field.id)
    pendingDelete.value = null
    await load()
  } catch (cause) {
    error.value = getAdminApiError(cause)
  }
}

onMounted(load)
</script>
<style src="../../assets/css/admin.css"></style>
