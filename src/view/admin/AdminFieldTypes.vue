<template>
  <div class="admin-shell">
    <AdminSidebar />
    <main class="admin-main">
      <header class="admin-topbar">
        <div class="admin-breadcrumb">Admin <span>/</span> Jenis lapangan</div>
        <div class="admin-profile">
          <strong class="admin-profile-name">{{ adminName }}</strong><span>Admin</span>
        </div>
      </header>
      <div class="admin-content">
        <div class="admin-page-heading">
          <div>
            <h1>Jenis lapangan</h1>
            <p>Atur kategori olahraga yang tersedia di STRYNA.</p>
          </div>
          <div class="admin-heading-actions">
            <button class="admin-month" type="button" @click="load" :disabled="loading">
              <RefreshCw :size="14" /> Muat ulang</button><button class="admin-primary-button" type="button" @click="addType">
              <Plus :size="14" /> Tambah jenis
            </button>
          </div>
        </div>
        <div v-if="error" class="admin-alert" role="alert">{{ error }}</div>
        <div v-if="notice" class="admin-notice" role="status">{{ notice }}</div>

        <div class="admin-management-grid type-management-grid">
          <section class="admin-panel admin-table-panel">
            <div class="admin-panel-heading">
              <div>
                <h2>{{ types.length }} jenis olahraga</h2>
                <p>Jumlah lapangan dihitung dari data lapangan.</p>
              </div>
            </div>
            <div class="admin-table-wrap">
              <table class="admin-table">
                <thead>
                  <tr>
                    <th>No.</th>
                    <th>Nama jenis</th>
                    <th>Lapangan</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(type, index) in types" :key="type.id">
                    <td>{{ String(index + 1).padStart(2, '0') }}</td>
                    <td>
                      <strong>{{ type.nama }}</strong><small v-if="type.deskripsi">{{ type.deskripsi }}</small>
                    </td>
                    <td>{{ fieldCounts.get(type.id) ?? 0 }} lapangan</td>
                    <td>
                      <div class="admin-row-actions">
                        <button type="button" aria-label="Edit jenis" @click="editType(type)">
                          <Pencil :size="13" /> Edit</button><button type="button" class="is-danger" aria-label="Hapus jenis" @click="remove(type)">
                          <Trash2 :size="13" /> Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                  <tr v-if="!loading && types.length === 0">
                    <td colspan="4" class="admin-table-empty">Belum ada jenis lapangan.</td>
                  </tr>
                  <tr v-if="loading">
                    <td colspan="4" class="admin-table-empty">Memuat data…</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
        <AdminModal v-if="modalOpen" :title="pageTitle" description="Nama jenis harus unik." @close="modalOpen = false"><form class="admin-form" @submit.prevent="submit">
            <label
              >Nama jenis<input
                v-model="form.nama"
                type="text"
                maxlength="50"
                placeholder="Contoh: Padel"
                required /></label><label
              >Deskripsi <span class="optional-label">(opsional)</span><textarea v-model="form.deskripsi" rows="3" placeholder="Deskripsi singkat jenis lapangan"></textarea>
            </label>
            <div class="modal-actions">
              <button class="admin-secondary-button" type="button" @click="modalOpen = false">Batal</button><button class="admin-primary-button" type="submit" :disabled="saving">
                {{ saving ? 'Menyimpan…' : editId ? 'Simpan perubahan' : 'Simpan jenis' }}
              </button>
            </div>
          </form></AdminModal
        >
        <AdminModal
          v-if="pendingDelete"
          title="Hapus jenis lapangan?"
          description="Tindakan ini tidak dapat dibatalkan."
          @close="pendingDelete = null"><p class="admin-confirm-copy">
            Yakin ingin menghapus <strong>{{ pendingDelete.nama }}</strong
            >?
          </p>
          <div class="modal-actions">
            <button class="admin-secondary-button" type="button" @click="pendingDelete = null">Batal</button><button class="admin-primary-button is-danger-button" type="button" @click="confirmDelete">
              Hapus jenis
            </button>
          </div></AdminModal
        >
      </div>
    </main>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-vue-next'
import AdminSidebar from './AdminSidebar.vue'
import AdminModal from './AdminModal.vue'
import {
  deleteAdminFieldType,
  getAdminApiError,
  getAdminFieldTypes,
  saveAdminFieldType,
  type AdminFieldType,
} from '../services/adminService'

const types = ref<AdminFieldType[]>([])
const fieldCounts = ref(new Map<number, number>())
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const notice = ref('')
const modalOpen = ref(false)
const pendingDelete = ref<AdminFieldType | null>(null)
const editId = ref<number | null>(null)
const form = reactive({ nama: '', deskripsi: '' })
const pageTitle = computed(() => (editId.value ? 'Edit jenis lapangan' : 'Tambah jenis lapangan'))
const adminName = computed(() => {
  try {
    return JSON.parse(localStorage.getItem('stryna_user') || '{}').nama || 'Admin'
  } catch {
    return 'Admin'
  }
})

function resetForm() {
  editId.value = null
  form.nama = ''
  form.deskripsi = ''
  notice.value = ''
}

function editType(type: AdminFieldType) {
  editId.value = type.id
  form.nama = type.nama
  form.deskripsi = type.deskripsi || ''
  notice.value = ''
  modalOpen.value = true
}
function addType() {
  resetForm()
  modalOpen.value = true
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await getAdminFieldTypes()
    types.value = result.types
    fieldCounts.value = new Map(
      result.types.map((type) => [type.id, result.fields.filter((field) => field.jenis_id === type.id).length]),
    )
  } catch (cause) {
    error.value = getAdminApiError(cause)
  } finally {
    loading.value = false
  }
}

async function submit() {
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    const result = await saveAdminFieldType(editId.value, {
      nama: form.nama.trim(),
      deskripsi: form.deskripsi.trim(),
    })
    resetForm()
    modalOpen.value = false
    notice.value = result.message
    await load()
  } catch (cause) {
    error.value = getAdminApiError(cause)
  } finally {
    saving.value = false
  }
}

function remove(type: AdminFieldType) {
  pendingDelete.value = type
}
async function confirmDelete() {
  const type = pendingDelete.value
  if (!type) return
  error.value = ''
  notice.value = ''
  try {
    const result = await deleteAdminFieldType(type.id)
    if (editId.value === type.id) resetForm()
    pendingDelete.value = null
    notice.value = result.message
    await load()
  } catch (cause) {
    error.value = getAdminApiError(cause)
  }
}

onMounted(load)
</script>
