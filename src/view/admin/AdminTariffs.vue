<template>
  <div class="admin-shell">
    <AdminSidebar />
    <main class="admin-main">
      <header class="admin-topbar">
        <div class="admin-breadcrumb">Admin <span>/</span> Tarif lapangan</div>
        <div class="admin-profile">
          <strong class="admin-profile-name">{{ adminName }}</strong><span>Admin</span>
        </div>
      </header>
      <div class="admin-content">
        <div class="admin-page-heading">
          <div>
            <h1>Tarif lapangan</h1>
            <p>Atur harga per jam berdasarkan hari dan penggunaan lampu.</p>
          </div>
          <button class="admin-month" type="button" @click="load" :disabled="loading">
            <RefreshCw :size="14" /> Muat ulang
          </button>
        </div>
        <div v-if="error" class="admin-alert" role="alert">{{ error }}</div>
        <div v-if="notice" class="admin-notice" role="status">{{ notice }}</div>

        <section class="admin-panel tariff-select-panel">
          <label class="admin-select-label"
            >Lapangan<select v-model="selectedField">
              <option value="" disabled>Pilih lapangan</option>
              <option v-for="field in fields" :key="field.id" :value="String(field.id)">{{ field.nama }}</option>
            </select></label
          >
          <div class="tariff-hours">
            <strong>Jam lampu: {{ lampHint }}</strong><span>Harga dihitung per jam berdasarkan kombinasi tarif yang dipilih.</span>
          </div>
        </section>

        <section class="admin-panel admin-table-panel tariff-table-panel">
          <div class="admin-panel-heading">
            <div>
              <h2>Tarif {{ currentField?.nama || '' }}</h2>
              <p>{{ visibleTariffs.length }} tarif terdaftar</p>
            </div>
            <button class="admin-primary-button compact" type="button" @click="addTariff" :disabled="!fields.length">
              <Plus :size="14" /> Tambah tarif
            </button>
          </div>
          <div class="admin-table-wrap">
            <table class="admin-table">
              <thead>
                <tr>
                  <th>Tipe hari</th>
                  <th>Periode</th>
                  <th>Lampu</th>
                  <th>Harga / jam</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="tariff in visibleTariffs" :key="tariff.id">
                  <td>
                    <strong>{{ tariff.tipe_hari === 'weekday' ? 'Weekday' : 'Weekend' }}</strong>
                  </td>
                  <td>
                    {{ tariff.tipe_hari === 'weekday' ? 'Senin–Jumat' : 'Sabtu–Minggu' }} ·
                    {{ Number(tariff.pakai_lampu) === 1 || tariff.pakai_lampu === true ? 'Malam' : 'Siang' }}
                  </td>
                  <td>{{ Number(tariff.pakai_lampu) === 1 || tariff.pakai_lampu === true ? 'Ya' : 'Tidak' }}</td>
                  <td>{{ money(tariff.harga_per_jam) }}</td>
                  <td>
                    <div class="admin-row-actions">
                      <button type="button" @click="editTariff(tariff)"><Pencil :size="13" /> Edit</button><button type="button" class="is-danger" @click="remove(tariff)">
                        <Trash2 :size="13" /> Hapus
                      </button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!loading && visibleTariffs.length === 0">
                  <td colspan="5" class="admin-table-empty">Belum ada tarif untuk lapangan ini.</td>
                </tr>
                <tr v-if="loading">
                  <td colspan="5" class="admin-table-empty">Memuat data…</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <AdminModal
          v-if="modalOpen"
          :title="editId ? 'Edit tarif' : 'Tambah tarif'"
          :description="`Lapangan: ${currentField?.nama || '—'}`"
          @close="modalOpen = false"
        >
          <form class="admin-form tariff-form" @submit.prevent="submit">
            <label
              >Tipe hari<select v-model="form.tipe_hari">
                <option value="weekday">Weekday</option>
                <option value="weekend">Weekend</option>
              </select></label
            >
            <label
              >Pakai lampu<select v-model="form.pakai_lampu">
                <option value="0">Tidak</option>
                <option value="1">Ya</option>
              </select></label
            >
            <label
              >Harga per jam<input
                v-model="form.harga_per_jam"
                type="number"
                min="0"
                step="0.01"
                placeholder="150000"
                required
            /></label>
            <div class="tariff-form-actions">
              <button class="admin-primary-button" type="submit" :disabled="saving || !selectedField">
                {{ saving ? 'Menyimpan…' : 'Simpan tarif' }}</button><button v-if="editId" class="admin-secondary-button" type="button" @click="clearForm">Batal</button>
            </div>
          </form>
        </AdminModal>
        <AdminModal
          v-if="pendingDelete"
          title="Hapus tarif?"
          description="Tindakan ini tidak dapat dibatalkan."
          @close="pendingDelete = null"><p class="admin-confirm-copy">
            Hapus tarif <strong>{{ pendingDelete.lapangan_nama }}</strong> ({{ pendingDelete.tipe_hari }})?
          </p>
          <div class="modal-actions">
            <button class="admin-secondary-button" type="button" @click="pendingDelete = null">Batal</button><button class="admin-primary-button is-danger-button" type="button" @click="confirmDelete">
              Hapus tarif
            </button>
          </div></AdminModal
        >
      </div>
    </main>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-vue-next'
import AdminSidebar from './AdminSidebar.vue'
import AdminModal from './AdminModal.vue'
import {
  deleteAdminTariff,
  getAdminApiError,
  getAdminTariffs,
  saveAdminTariff,
  type AdminField,
  type AdminTariff,
} from '../services/adminService'

const fields = ref<AdminField[]>([])
const tariffs = ref<AdminTariff[]>([])
const selectedField = ref('')
const editId = ref<number | null>(null)
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const notice = ref('')
const modalOpen = ref(false)
const pendingDelete = ref<AdminTariff | null>(null)
const form = reactive({ tipe_hari: 'weekday' as 'weekday' | 'weekend', pakai_lampu: '0', harga_per_jam: '' })
const currentField = computed(() => fields.value.find((field) => String(field.id) === selectedField.value))
const adminName = computed(() => {
  try {
    return JSON.parse(localStorage.getItem('stryna_user') || '{}').nama || 'Admin'
  } catch {
    return 'Admin'
  }
})
const visibleTariffs = computed(() =>
  tariffs.value.filter((tariff) => String(tariff.lapangan_id) === selectedField.value),
)
const lampHint = computed(() =>
  currentField.value
    ? `${currentField.value.jam_mulai_lampu || '17:00'} · ${currentField.value.jam_tutup || '22:00'}`
    : 'Pilih lapangan untuk melihat jadwal lampu.',
)

function clearForm() {
  editId.value = null
  form.tipe_hari = 'weekday'
  form.pakai_lampu = '0'
  form.harga_per_jam = ''
}
function addTariff() {
  clearForm()
  modalOpen.value = true
}

function editTariff(tariff: AdminTariff) {
  editId.value = tariff.id
  form.tipe_hari = tariff.tipe_hari as 'weekday' | 'weekend'
  form.pakai_lampu = Number(tariff.pakai_lampu) === 1 || tariff.pakai_lampu === true ? '1' : '0'
  form.harga_per_jam = String(tariff.harga_per_jam)
  modalOpen.value = true
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await getAdminTariffs()
    fields.value = result.fields
    tariffs.value = result.tariffs
    if (!selectedField.value || !result.fields.some((field) => String(field.id) === selectedField.value)) {
      selectedField.value = result.fields[0] ? String(result.fields[0].id) : ''
    }
  } catch (cause) {
    error.value = getAdminApiError(cause)
  } finally {
    loading.value = false
  }
}

async function submit() {
  if (!selectedField.value) return
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    const result = await saveAdminTariff(editId.value, {
      lapangan_id: Number(selectedField.value),
      tipe_hari: form.tipe_hari,
      pakai_lampu: Number(form.pakai_lampu) as 0 | 1,
      harga_per_jam: Number(form.harga_per_jam),
    })
    notice.value = result.message
    clearForm()
    modalOpen.value = false
    await load()
  } catch (cause) {
    error.value = getAdminApiError(cause)
  } finally {
    saving.value = false
  }
}

function remove(tariff: AdminTariff) {
  pendingDelete.value = tariff
}
async function confirmDelete() {
  const tariff = pendingDelete.value
  if (!tariff) return
  error.value = ''
  notice.value = ''
  try {
    const result = await deleteAdminTariff(tariff.id)
    notice.value = result.message
    if (editId.value === tariff.id) clearForm()
    pendingDelete.value = null
    await load()
  } catch (cause) {
    error.value = getAdminApiError(cause)
  }
}

function money(value: number | string) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(
    Number(value) || 0,
  )
}

watch(selectedField, () => clearForm())
onMounted(load)
</script>
