<template>
  <div class="admin-shell petugas-shell">
    <PetugasSidebar />
    <main class="admin-main">
      <header class="admin-topbar">
        <div class="admin-breadcrumb">Petugas <span>/</span> Buat booking</div>
        <div class="admin-profile">
          <strong class="admin-profile-name">{{ profile?.nama || 'Petugas' }}</strong><span>{{ profile?.email || profile?.username || 'petugas' }}</span>
        </div>
      </header>
      <div class="admin-content">
        <button class="admin-back-link" type="button" @click="router.push('/petugas/booking')">
          <ArrowLeft :size="16" /> Kembali ke daftar booking
        </button>
        <div class="admin-page-heading">
          <div>
            <h1>Booking atas nama penyewa</h1>
            <p>Bantu penyewa mendapatkan jadwal lapangan.</p>
          </div>
          <button class="admin-month" type="button" @click="load" :disabled="busy">
            <RefreshCw :size="15" /> Muat ulang
          </button>
        </div>
        <div v-if="error" class="admin-alert" role="alert">{{ error }}</div>
        <div v-if="busy" class="admin-panel admin-empty-page">Memuat pilihan booking…</div>
        <div v-else-if="!tenants.length || !fields.length" class="admin-alert" role="status">
          {{ !tenants.length ? 'Belum ada penyewa aktif untuk dipilih.' : 'Belum ada lapangan aktif untuk dibooking.' }}
        </div>
        <form v-else class="petugas-create-grid" @submit.prevent="submit">
          <section class="admin-panel">
            <div class="admin-panel-heading">
              <div>
                <h2>Pilih penyewa</h2>
                <p>Data penyewa dan lapangan aktif berasal dari database.</p>
              </div>
            </div>
            <div class="petugas-form">
              <label
                >Cari dan pilih penyewa<select v-model="form.user_id" required>
                  <option value="" disabled>Pilih penyewa</option>
                  <option v-for="tenant in tenants" :key="tenant.id" :value="String(tenant.id)">
                    {{ tenant.nama }} · {{ tenant.username }}
                  </option>
                </select></label><label
                >Lapangan<select v-model="form.lapangan_id" required>
                  <option value="" disabled>Pilih lapangan</option>
                  <option v-for="field in fields" :key="field.id" :value="String(field.id)">{{ field.nama }}</option>
                </select></label><label>Tanggal<input v-model="form.tanggal" type="date" :min="localDate()" required /></label>
              <div class="petugas-time-grid">
                <label
                  >Jam mulai<select v-model="form.jam_mulai" required>
                    <option value="" disabled>Pilih jam</option>
                    <option v-for="hour in hourOptions" :key="hour" :value="hour">{{ hour }}</option>
                  </select></label><label
                  >Jam selesai<select v-model="form.jam_selesai" required>
                    <option value="" disabled>Pilih jam</option>
                    <option v-for="hour in endOptions" :key="hour" :value="hour">{{ hour }}</option>
                  </select></label
                >
              </div>
              <p v-if="hasConflict" class="petugas-inline-message is-error">
                Rentang waktu ini bertabrakan dengan booking lain.
              </p>
              <p v-else class="petugas-form-hint">
                Pilih jam penuh sesuai operasional lapangan. Sistem menghitung harga dan memeriksa bentrok saat
                disimpan.
              </p>
              <div v-if="bookedSlots.length" class="petugas-booked-list">
                <strong>Jadwal terisi pada tanggal ini</strong>
                <ul class="petugas-slot-list">
                  <li v-for="slot in bookedSlots" :key="slot">{{ slot }}</li>
                </ul>
              </div>
              <button class="admin-primary-button" type="submit" :disabled="saving || hasConflict">
                <CalendarPlus :size="16" /> {{ saving ? 'Menyimpan booking…' : 'Simpan booking' }}
              </button>
            </div>
          </section>
          <aside class="admin-panel petugas-summary">
            <div class="admin-panel-heading">
              <div>
                <h2>Ringkasan booking</h2>
                <p>Pastikan pilihan sesuai permintaan penyewa.</p>
              </div>
            </div>
            <dl class="petugas-summary-list">
              <div>
                <dt>Penyewa</dt>
                <dd>{{ tenants.find((tenant) => String(tenant.id) === form.user_id)?.nama || 'Pilih penyewa' }}</dd>
              </div>
              <div>
                <dt>Lapangan</dt>
                <dd>{{ selectedField?.nama || 'Pilih lapangan' }}</dd>
              </div>
              <div>
                <dt>Tanggal</dt>
                <dd>{{ form.tanggal ? formatPetugasDate(form.tanggal) : 'Pilih tanggal' }}</dd>
              </div>
              <div>
                <dt>Waktu</dt>
                <dd>{{ form.jam_mulai || '—' }}–{{ form.jam_selesai || '—' }}</dd>
              </div>
            </dl>
            <p class="petugas-inline-message">
              Total pembayaran dihitung otomatis oleh backend berdasarkan tarif lapangan.
            </p>
          </aside>
        </form>
        <footer class="admin-page-footer">STRYNA Petugas · Booking penyewa</footer>
      </div>
    </main>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ArrowLeft, CalendarPlus, RefreshCw } from 'lucide-vue-next'
import { useRoute, useRouter } from 'vue-router'
import PetugasSidebar from './PetugasSidebar.vue'
import {
  createPetugasBooking,
  formatPetugasDate,
  getPetugasApiError,
  getPetugasFormOptions,
  getPetugasProfile,
  getPetugasSchedule,
  type PetugasFieldOption,
  type PetugasProfile,
  type PetugasTenantOption,
} from '../services/petugasService'
const route = useRoute(),
  router = useRouter(),
  profile = ref<PetugasProfile | null>(null),
  fields = ref<PetugasFieldOption[]>([]),
  tenants = ref<PetugasTenantOption[]>([]),
  busy = ref(true),
  saving = ref(false),
  error = ref(''),
  notice = ref(''),
  schedule = ref<Array<{ jam_mulai: string; jam_selesai: string; status: string }>>([])
function localDate() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
const form = reactive({
  user_id: '',
  lapangan_id: String(route.query.lapangan_id || ''),
  tanggal: String(route.query.tanggal || localDate()),
  jam_mulai: String(route.query.jam_mulai || ''),
  jam_selesai: String(route.query.jam_selesai || ''),
})
const selectedField = computed(() => fields.value.find((field) => String(field.id) === form.lapangan_id))
const hourOptions = computed(() => {
  if (!selectedField.value) return []
  const start = Number(String(selectedField.value.jam_buka).slice(0, 2)),
    end = Number(String(selectedField.value.jam_tutup).slice(0, 2))
  return Array.from({ length: Math.max(0, end - start) }, (_, index) => `${String(start + index).padStart(2, '0')}:00`)
})
const endOptions = computed(() => {
  const closing = String(selectedField.value?.jam_tutup || '').slice(0, 5)
  return [...hourOptions.value, closing].filter((hour) => hour > form.jam_mulai)
})
const bookedSlots = computed(() =>
  schedule.value
    .filter((item) => item.status !== 'dibatalkan')
    .map((item) => `${String(item.jam_mulai).slice(0, 5)}–${String(item.jam_selesai).slice(0, 5)}`),
)
const hasConflict = computed(() => {
  if (!form.jam_mulai || !form.jam_selesai) return false
  const start = Number(form.jam_mulai.slice(0, 2)) * 60,
    end = Number(form.jam_selesai.slice(0, 2)) * 60
  return schedule.value.some((item) => {
    if (item.status === 'dibatalkan') return false
    const bookedStart = Number(String(item.jam_mulai).slice(0, 2)) * 60,
      bookedEnd = Number(String(item.jam_selesai).slice(0, 2)) * 60
    return bookedStart < end && bookedEnd > start
  })
})
async function load() {
  busy.value = true
  error.value = ''
  try {
    const [options, user] = await Promise.all([getPetugasFormOptions(), getPetugasProfile()])
    tenants.value = options.penyewa
    fields.value = options.lapangan
    profile.value = user
    if (!form.user_id && tenants.value[0]) form.user_id = String(tenants.value[0].id)
    if (!form.lapangan_id && fields.value[0]) form.lapangan_id = String(fields.value[0].id)
    const firstStart = hourOptions.value[0],
      firstEnd = endOptions.value[0]
    if (!form.jam_mulai && firstStart) form.jam_mulai = firstStart
    if (!form.jam_selesai && firstEnd) form.jam_selesai = firstEnd
  } catch (cause) {
    error.value = getPetugasApiError(cause)
  } finally {
    busy.value = false
  }
}
async function loadSchedule() {
  if (!form.lapangan_id || !form.tanggal) {
    schedule.value = []
    return
  }
  try {
    schedule.value = await getPetugasSchedule(Number(form.lapangan_id), form.tanggal)
  } catch (cause) {
    error.value = getPetugasApiError(cause)
  }
}
let lastScheduleKey = ''
watch(
  () => [form.lapangan_id, form.tanggal],
  () => {
    const key = `${form.lapangan_id}:${form.tanggal}`
    if (!lastScheduleKey) {
      lastScheduleKey = key
      void loadSchedule()
      return
    }
    lastScheduleKey = key
    form.jam_mulai = ''
    form.jam_selesai = ''
    void loadSchedule()
  },
)
watch(
  () => form.jam_mulai,
  () => {
    if (!endOptions.value.includes(form.jam_selesai)) form.jam_selesai = endOptions.value[0] || ''
  },
)
async function submit() {
  if (hasConflict.value) {
    error.value = 'Jadwal bertabrakan dengan booking yang sudah ada.'
    return
  }
  if (!form.user_id || !form.lapangan_id || !form.jam_mulai || !form.jam_selesai) {
    error.value = 'Lengkapi semua data booking.'
    return
  }
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    const result = await createPetugasBooking({
      user_id: Number(form.user_id),
      lapangan_id: Number(form.lapangan_id),
      tanggal: form.tanggal,
      jam_mulai: form.jam_mulai,
      jam_selesai: form.jam_selesai,
    })
    notice.value = result.message || 'Booking berhasil dibuat.'
    await router.replace(`/petugas/booking/${result.data.id}`)
  } catch (cause) {
    error.value = getPetugasApiError(cause)
  } finally {
    saving.value = false
  }
}
onMounted(load)
</script>
<style src="../../assets/css/petugas.css"></style>
