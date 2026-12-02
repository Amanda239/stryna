<template>
  <div class="admin-shell user-shell">
    <PenyewaSidebar />
    <main class="admin-main">
      <header class="admin-topbar">
        <div class="admin-breadcrumb">Penyewa <span>/</span> Buat booking</div>
        <div class="admin-profile">
          <strong class="admin-profile-name">{{ profile?.nama || 'Penyewa' }}</strong><span>{{ profile?.email || profile?.username || 'penyewa' }}</span>
        </div>
      </header>
      <div class="admin-content">
        <button class="admin-back-link" type="button" @click="router.push('/penyewa/jadwal')">
          <ArrowLeft :size="15" /> Kembali ke jadwal
        </button>
        <div class="admin-page-heading">
          <div>
            <h1>Buat booking</h1>
            <p>Periksa jadwal dan rincian biaya sebelum melanjutkan.</p>
          </div>
          <button class="admin-month" type="button" @click="loadBase" :disabled="loading">
            <RefreshCw :size="15" /> Muat ulang
          </button>
        </div>
        <ol class="user-stepper">
          <li class="is-current">01 · Pilih jadwal</li>
          <li>02 · Rincian booking</li>
          <li>03 · Bukti booking</li>
        </ol>
        <div v-if="error" class="admin-alert" role="alert">{{ error }}</div>
        <div v-if="loading" class="admin-panel admin-empty-page">Memuat data lapangan…</div>
        <form v-else-if="field" class="user-booking-layout" @submit.prevent="submit">
          <section class="admin-panel">
            <div class="admin-panel-heading">
              <div>
                <h2>Detail permainan</h2>
                <p>Atas nama {{ profile?.nama }} · {{ profile?.username }}</p>
              </div>
            </div>
            <div class="user-form">
              <label
                >Lapangan<select v-model="form.lapangan_id">
                  <option v-for="item in fields" :key="item.id" :value="String(item.id)">
                    {{ item.nama }} · {{ item.jenis_nama }}
                  </option>
                </select></label><label>Tanggal bermain<input v-model="form.tanggal" type="date" :min="localDate()" required /></label>
              <div class="user-form-time-grid">
                <label
                  >Jam mulai<select v-model="form.jam_mulai" required>
                    <option v-for="hour in hourOptions" :key="hour" :value="hour">{{ hour }}</option>
                  </select></label><label
                  >Jam selesai<select v-model="form.jam_selesai" required>
                    <option v-for="hour in endOptions" :key="hour" :value="hour">{{ hour }}</option>
                  </select></label
                >
              </div>
              <p v-if="hasConflict" class="admin-alert">Jadwal ini bertabrakan dengan booking yang sudah tersimpan.</p>
              <p v-else class="user-form-hint">
                Jam booking menggunakan satuan penuh. Backend akan memeriksa ketersediaan sekali lagi saat disimpan.
              </p>
              <button class="admin-primary-button" type="submit" :disabled="saving || hasConflict || !hasTariff">
                <CalendarCheck2 :size="16" /> {{ saving ? 'Menyimpan booking…' : 'Simpan booking' }}
              </button>
            </div>
          </section>
          <aside class="admin-panel user-summary-panel">
            <div class="admin-panel-heading">
              <div>
                <h2>Ringkasan booking</h2>
                <p>Tarif menyesuaikan hari dan penggunaan lampu.</p>
              </div>
            </div>
            <dl class="user-summary-list">
              <div>
                <dt>Lapangan</dt>
                <dd>{{ field.nama }}</dd>
              </div>
              <div>
                <dt>Tanggal</dt>
                <dd>{{ formatPenyewaDate(form.tanggal) }}</dd>
              </div>
              <div>
                <dt>Jam</dt>
                <dd>{{ form.jam_mulai }}–{{ form.jam_selesai }}</dd>
              </div>
              <div>
                <dt>Durasi</dt>
                <dd>{{ selectedHours.length }} jam</dd>
              </div>
              <div v-for="hour in selectedHours" :key="hour">
                <dt>
                  {{ hour }}
                  {{ Number(hour.slice(0, 2)) >= Number(field.jam_mulai_lampu.slice(0, 2)) ? '· Lampu' : '· Siang' }}
                </dt>
                <dd>{{ rateAt(hour) ? formatPenyewaMoney(rateAt(hour)) : 'Tarif belum tersedia' }}</dd>
              </div>
            </dl>
            <div class="user-total">
              <span>Total biaya</span><strong>{{ hasTariff ? formatPenyewaMoney(total) : '—' }}</strong>
            </div>
            <button
              class="admin-primary-button user-submit-summary"
              type="submit"
              :disabled="saving || hasConflict || !hasTariff"
            >
              {{ saving ? 'Menyimpan…' : 'Simpan booking →' }}
            </button>
            <p class="user-help-text">
              Booking tercatat sebagai menunggu pembayaran. Pembayaran dikonfirmasi oleh petugas.
            </p>
          </aside>
        </form>
        <div v-else class="admin-panel admin-empty-page">Belum ada lapangan aktif. Silakan coba lagi nanti.</div>
        <footer class="admin-page-footer">STRYNA · Booking penyewa</footer>
      </div>
    </main>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ArrowLeft, CalendarCheck2, RefreshCw } from 'lucide-vue-next'
import { useRoute, useRouter } from 'vue-router'
import PenyewaSidebar from './PenyewaSidebar.vue'
import {
  createPenyewaBooking,
  formatPenyewaDate,
  formatPenyewaMoney,
  getPenyewaError,
  getPenyewaOptions,
  getPenyewaProfile,
  getPenyewaSchedule,
  type PenyewaField,
  type PenyewaProfile,
  type PenyewaScheduleEntry,
  type PenyewaTariff,
} from '../services/penyewaService'
function localDate() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}
const route = useRoute(),
  router = useRouter(),
  profile = ref<PenyewaProfile | null>(null),
  fields = ref<PenyewaField[]>([]),
  tariffs = ref<PenyewaTariff[]>([]),
  schedule = ref<PenyewaScheduleEntry[]>([]),
  loading = ref(true),
  saving = ref(false),
  error = ref(''),
  notice = ref('')
const form = reactive({
  lapangan_id: String(route.query.lapangan_id || ''),
  tanggal: String(route.query.tanggal || localDate()),
  jam_mulai: String(route.query.jam_mulai || ''),
  jam_selesai: String(route.query.jam_selesai || ''),
})
const field = computed(() => fields.value.find((item) => String(item.id) === form.lapangan_id))
const hourOptions = computed(() => {
  if (!field.value) return []
  const start = Number(String(field.value.jam_buka).slice(0, 2)),
    end = Number(String(field.value.jam_tutup).slice(0, 2))
  return Array.from({ length: Math.max(0, end - start) }, (_, index) => `${String(start + index).padStart(2, '0')}:00`)
})
const endOptions = computed(() => {
  const closing = String(field.value?.jam_tutup || '').slice(0, 5)
  return [...hourOptions.value, closing].filter((hour) => hour > form.jam_mulai)
})
const selectedHours = computed(() =>
  hourOptions.value.filter(
    (hour) => form.jam_mulai && form.jam_selesai && hour >= form.jam_mulai && hour < form.jam_selesai,
  ),
)
const hasConflict = computed(() => {
  if (!form.jam_mulai || !form.jam_selesai) return false
  const start = Number(form.jam_mulai.slice(0, 2)) * 60,
    end = Number(form.jam_selesai.slice(0, 2)) * 60
  return schedule.value.some(
    (item) =>
      item.status !== 'dibatalkan' &&
      Number(String(item.jam_mulai).slice(0, 2)) * 60 < end &&
      Number(String(item.jam_selesai).slice(0, 2)) * 60 > start,
  )
})
function rateAt(hour: string) {
  if (!field.value) return 0
  const day = new Date(`${form.tanggal}T12:00:00`).getDay(),
    type = day === 0 || day === 6 ? 'weekend' : 'weekday',
    light = Number(hour.slice(0, 2)) >= Number(String(field.value.jam_mulai_lampu).slice(0, 2))
  const rate = tariffs.value.find(
    (item) =>
      Number(item.lapangan_id) === field.value?.id &&
      item.tipe_hari === type &&
      (Number(item.pakai_lampu) === 1) === light,
  )
  return Number(rate?.harga_per_jam) || 0
}
const total = computed(() => selectedHours.value.reduce((sum, hour) => sum + rateAt(hour), 0))
const hasTariff = computed(
  () => selectedHours.value.length > 0 && selectedHours.value.every((hour) => rateAt(hour) > 0),
)
async function loadBase() {
  loading.value = true
  error.value = ''
  try {
    const [options, user] = await Promise.all([getPenyewaOptions(), getPenyewaProfile()])
    fields.value = options.lapangan
    tariffs.value = options.tarif
    profile.value = user
    if (!fields.value.some((item) => String(item.id) === form.lapangan_id))
      form.lapangan_id = fields.value[0] ? String(fields.value[0].id) : ''
    if (!form.jam_mulai && hourOptions.value[0]) form.jam_mulai = hourOptions.value[0]
    if (!form.jam_selesai && endOptions.value[0]) form.jam_selesai = endOptions.value[0]
  } catch (cause) {
    error.value = getPenyewaError(cause)
  } finally {
    loading.value = false
  }
}
let lastScheduleKey = ''
async function loadSchedule() {
  if (!form.lapangan_id || !form.tanggal) {
    schedule.value = []
    return
  }
  try {
    schedule.value = await getPenyewaSchedule(Number(form.lapangan_id), form.tanggal)
  } catch (cause) {
    error.value = getPenyewaError(cause)
  }
}
watch(
  () => [form.lapangan_id, form.tanggal],
  () => {
    const key = `${form.lapangan_id}:${form.tanggal}`
    if (!lastScheduleKey) {
      lastScheduleKey = key
      void loadSchedule()
      return
    }
    if (key !== lastScheduleKey) {
      lastScheduleKey = key
      form.jam_mulai = ''
      form.jam_selesai = ''
      void loadSchedule()
    }
  },
)
watch(
  () => form.jam_mulai,
  () => {
    if (!endOptions.value.includes(form.jam_selesai)) form.jam_selesai = endOptions.value[0] || ''
  },
)
async function submit() {
  if (!field.value || !form.jam_mulai || !form.jam_selesai) {
    error.value = 'Lengkapi lapangan, tanggal, dan jam bermain.'
    return
  }
  if (!hasTariff.value) {
    error.value = 'Tarif untuk kombinasi hari dan lampu ini belum tersedia.'
    return
  }
  if (hasConflict.value) {
    error.value = 'Waktu yang dipilih bertabrakan dengan booking lain.'
    return
  }
  saving.value = true
  error.value = ''
  try {
    const result = await createPenyewaBooking({
      lapangan_id: field.value.id,
      tanggal: form.tanggal,
      jam_mulai: form.jam_mulai,
      jam_selesai: form.jam_selesai,
    })
    await router.replace(`/penyewa/booking/${result.data.id}/bukti`)
  } catch (cause) {
    error.value = getPenyewaError(cause)
  } finally {
    saving.value = false
  }
}
onMounted(loadBase)
</script>
<style src="../../assets/css/user.css"></style>
