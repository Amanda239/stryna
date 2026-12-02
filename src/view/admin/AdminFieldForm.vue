<template>
  <AdminModal
    size="large"
    :title="isEdit ? 'Edit lapangan' : 'Tambah lapangan'"
    description="Lengkapi informasi lapangan sebelum disimpan."
    @close="emit('close')"
  >
    <div v-if="error" class="admin-alert" role="alert">{{ error }}</div>
    <div v-if="loading" class="admin-empty-page">Memuat data…</div>
    <form v-else class="admin-form admin-field-form-layout" @submit.prevent="submit">
      <section class="field-form-section field-form-main">
        <h2>Informasi dasar</h2>
        <div class="field-form-grid">
          <label
            >Nama lapangan<input
              v-model="form.nama"
              type="text"
              maxlength="100"
              placeholder="Contoh: Padel 02"
              required
          /></label>
          <label
            >Jenis lapangan<select v-model="form.jenis_id" required>
              <option value="" disabled>Pilih jenis lapangan</option>
              <option v-for="type in types" :key="type.id" :value="String(type.id)">{{ type.nama }}</option>
            </select><small v-if="!types.length">Tambahkan jenis lapangan terlebih dahulu.</small></label
          >
        </div>

        <h3>Jam operasional</h3>
        <div class="field-time-grid">
          <label>Jam buka<input v-model="form.jam_buka" type="time" required /></label>
          <label>Jam tutup<input v-model="form.jam_tutup" type="time" required /></label>
          <label>Jam mulai lampu<input v-model="form.jam_mulai_lampu" type="time" required /></label>
          <label
            >Status<select v-model="form.status">
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select></label
          >
        </div>

        <label class="field-description"
          >Deskripsi <span class="optional-label">(opsional)</span
          ><textarea v-model="form.deskripsi" rows="2" placeholder="Deskripsi lapangan"></textarea
        ></label>
      </section>

      <aside class="field-form-section field-form-image">
        <h2>Gambar lapangan</h2>
        <img
          v-if="previewUrl || originalImage"
          class="field-image-preview"
          :src="previewUrl || originalImage"
          alt="Pratinjau lapangan"
        />
        <div v-else class="field-image-empty"><ImagePlus :size="26" /><span>Pratinjau gambar</span></div>
        <p v-if="imageFile" class="field-image-name">{{ imageFile.name }}</p>
        <label class="admin-upload-button"
          ><ImagePlus :size="14" /> {{ imageFile ? 'Ganti gambar' : 'Pilih gambar'
          }}<input type="file" accept="image/*" @change="chooseImage"
        /></label>
        <small>Gambar wajib untuk lapangan baru.</small>
      </aside>

      <div class="field-form-actions">
        <button class="admin-secondary-button" type="button" @click="emit('close')">Batal</button>
        <button class="admin-primary-button" type="submit" :disabled="saving || !types.length">
          {{ saving ? 'Menyimpan…' : 'Simpan lapangan' }}
        </button>
      </div>
    </form>
  </AdminModal>
</template>
<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { ImagePlus } from 'lucide-vue-next'
import AdminModal from './AdminModal.vue'
import {
  getAdminApiError,
  getAdminField,
  getAdminFieldTypeOptions,
  saveAdminField,
  type AdminField,
  type AdminFieldType,
} from '../services/adminService'
const props = defineProps<{ fieldId: number | null }>()
const emit = defineEmits<{ close: []; saved: [] }>()
const types = ref<AdminFieldType[]>([]),
  loading = ref(true),
  saving = ref(false),
  error = ref('')
const imageFile = ref<File | null>(null),
  previewUrl = ref(''),
  originalImage = ref('')
const isEdit = computed(() => props.fieldId !== null)
const form = reactive({
  nama: '',
  jenis_id: '',
  jam_buka: '08:00',
  jam_tutup: '23:00',
  jam_mulai_lampu: '17:00',
  status: 'aktif' as 'aktif' | 'nonaktif',
  deskripsi: '',
})
function imageUrl(path: string | null) {
  return path ? (/^https?:\/\//i.test(path) ? path : `/uploads/${path.replace(/^\/+/, '')}`) : ''
}
function setField(field: AdminField) {
  form.nama = field.nama
  form.jenis_id = String(field.jenis_id)
  form.jam_buka = String(field.jam_buka || '08:00').slice(0, 5)
  form.jam_tutup = String(field.jam_tutup || '23:00').slice(0, 5)
  form.jam_mulai_lampu = String(field.jam_mulai_lampu || '17:00').slice(0, 5)
  form.status = field.status
  form.deskripsi = field.deskripsi || ''
  originalImage.value = imageUrl(field.gambar)
}
async function load() {
  loading.value = true
  try {
    types.value = await getAdminFieldTypeOptions()
    if (props.fieldId) setField(await getAdminField(props.fieldId))
    else if (types.value[0]) form.jenis_id = String(types.value[0].id)
  } catch (cause) {
    error.value = getAdminApiError(cause)
  } finally {
    loading.value = false
  }
}
function chooseImage(event: Event) {
  const input = event.target as HTMLInputElement,
    file = input.files?.[0]
  if (!file) return
  if (!file.type.startsWith('image/')) {
    error.value = 'Pilih file gambar yang valid.'
    input.value = ''
    return
  }
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  imageFile.value = file
  previewUrl.value = URL.createObjectURL(file)
  error.value = ''
}
async function submit() {
  if (!isEdit.value && !imageFile.value) {
    error.value = 'Gambar lapangan wajib diunggah.'
    return
  }
  saving.value = true
  error.value = ''
  try {
    const payload = new FormData()
    for (const [key, value] of Object.entries(form)) payload.append(key, String(value).trim())
    if (imageFile.value) payload.append('gambar', imageFile.value)
    await saveAdminField(props.fieldId, payload)
    emit('saved')
    emit('close')
  } catch (cause) {
    error.value = getAdminApiError(cause)
  } finally {
    saving.value = false
  }
}
onMounted(load)
onUnmounted(() => {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
})
</script>
<style src="../../assets/css/admin.css"></style>
<style scoped>
.admin-modal .admin-form.admin-field-form-layout {
  grid-template-columns: minmax(0, 1fr) minmax(230px, 290px);
  align-items: start;
  gap: 14px;
}
.field-form-section {
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--admin-line-soft);
  border-radius: var(--radius);
  background: #fff;
}
.field-form-image {
  align-self: stretch;
  display: flex;
  flex-direction: column;
}
.field-form-section > h2 {
  margin: 0 0 12px;
  color: #3e3039;
  font-family: var(--font-sans);
  font-size: 16px;
  font-weight: var(--fw-semibold);
}
.field-form-section > h3 {
  margin: 14px 0 0;
  color: #4b3b46;
  font-family: var(--font-sans);
  font-size: var(--fs-base);
  font-weight: var(--fw-semibold);
}
.field-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.field-time-grid {
  gap: 12px;
}
.field-description {
  grid-column: 1 / -1;
}
.field-form-image > small {
  margin-top: 8px;
  display: block;
  color: #958b92;
  font-size: var(--fs-sm);
}
.admin-modal .field-image-preview,
.admin-modal .field-image-empty {
  height: auto;
  min-height: 150px;
  flex: 1 1 auto;
}
.admin-modal .admin-form label.admin-upload-button {
  margin-top: 12px;
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: var(--control-h);
  padding: 0 14px;
  white-space: nowrap;
  background: #fff;
}
.admin-modal .admin-form label.admin-upload-button:hover {
  border-color: #c7aab9;
  background: #fcf9fb;
}
.admin-modal .field-form-actions {
  position: sticky;
  bottom: 0;
  z-index: 3;
  grid-column: 1 / -1;
  margin: 0;
  padding: 12px 0 0;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  border-top: 1px solid var(--admin-line-soft);
  background: #fff;
}
.field-form-actions .admin-secondary-button {
  min-width: 84px;
}
.field-form-actions .admin-primary-button {
  min-width: 160px;
  flex: 0 1 auto;
}
@media (max-width: 720px) {
  .admin-modal .admin-form.admin-field-form-layout {
    grid-template-columns: 1fr;
  }
  .admin-modal .field-form-actions {
    flex-wrap: wrap;
    justify-content: stretch;
  }
  .field-form-actions > button {
    flex: 1;
  }
}
</style>
