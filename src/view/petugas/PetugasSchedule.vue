<template>
  <div class="admin-shell petugas-shell">
    <PetugasSidebar />
    <main class="admin-main">
      <header class="admin-topbar">
        <div class="admin-breadcrumb">Petugas <span>/</span> Jadwal lapangan</div>
        <div class="admin-profile">
          <strong class="admin-profile-name">{{ profile?.nama || 'Petugas' }}</strong><span>{{ profile?.email || profile?.username || 'petugas' }}</span>
        </div>
      </header>
      <div class="admin-content">
        <div class="admin-page-heading">
          <div>
            <h1>Jadwal lapangan</h1>
            <p>Pantau slot kosong dan booking yang sudah terisi.</p>
          </div>
          <div class="admin-heading-actions">
            <div class="petugas-view-tabs">
              <button type="button" :class="{ 'is-active': mode === 'hari' }" @click="mode = 'hari'">Harian</button>
              <button type="button" :class="{ 'is-active': mode === 'minggu' }" @click="mode = 'minggu'">
                Mingguan
              </button>
            </div>
            <button class="admin-month" type="button" @click="reload" :disabled="loading">
              <RefreshCw :size="15" /> Muat ulang
            </button>
          </div>
        </div>
        <div v-if="error" class="admin-alert" role="alert">{{ error }}</div>

        <section v-if="selectedField" class="admin-panel petugas-field-summary">
          <img
            v-if="selectedField.gambar"
            class="petugas-field-image"
            :src="imageUrl(selectedField.gambar)"
            :alt="selectedField.nama"
          />
          <div v-else class="petugas-field-image petugas-field-image-empty">Foto lapangan</div>
          <div class="petugas-field-copy">
            <span class="petugas-field-badge">Jadwal lapangan</span>
            <h2>{{ selectedField.nama }}</h2>
            <p>
              Jam operasional {{ String(selectedField.jam_buka).slice(0, 5) }}–{{
                String(selectedField.jam_tutup).slice(0, 5)
              }}
              · {{ hours.length }} slot per jam
            </p>
            <strong>{{ occupiedCount }} slot terisi pada {{ formatPetugasDate(form.tanggal) }}</strong>
          </div>
          <div class="petugas-field-picker">
            <label
              >Lapangan<select v-model="form.lapangan_id">
                <option v-for="field in fields" :key="field.id" :value="String(field.id)">{{ field.nama }}</option>
              </select></label
            >
            <label v-if="mode === 'hari'">Tanggal<input v-model="form.tanggal" type="date" /></label>
          </div>
        </section>

        <section v-if="mode === 'hari'" class="admin-panel petugas-slot-panel">
          <div class="admin-panel-heading">
            <div>
              <h2><CalendarDays :size="18" /> {{ selectedField?.nama || 'Pilih lapangan' }}</h2>
              <p>
                {{ formatPetugasDate(form.tanggal) }} · {{ occupiedCount }} dari {{ hours.length }} slot terisi · Klik slot
                kosong untuk booking
              </p>
            </div>
          </div>
          <div v-if="loading" class="petugas-slot-empty">Memuat jadwal…</div>
          <div v-else-if="!hours.length" class="petugas-slot-empty">Jam operasional belum tersedia.</div>
          <div v-else class="petugas-slot-grid">
            <button
              v-for="slot in hours"
              :key="slot"
              type="button"
              class="petugas-slot"
              :class="entryAt(slot, rows) ? 'is-booked' : 'is-free'"
              :disabled="Boolean(entryAt(slot, rows))"
              @click="openBooking(slot)"
            >
              <strong>{{ slot.slice(0, 5) }}</strong>
              <span>{{ `${slot.slice(0, 5)}–${String(Number(slot.slice(0, 2)) + 1).padStart(2, '0')}:00` }}</span>
              <small v-if="entryAt(slot, rows)">{{ statusLabel(entryAt(slot, rows)!.status) }}</small>
              <small v-else>Klik untuk booking</small>
            </button>
          </div>
        </section>

        <section v-else class="admin-panel petugas-slot-panel">
          <div class="admin-panel-heading">
            <div>
              <h2>Jadwal mingguan</h2>
              <p>{{ weekLabel }} · Klik slot kosong untuk booking</p>
            </div>
            <div class="petugas-week-nav">
              <button type="button" @click="weekOffset--"><ChevronLeft :size="16" /> Sebelumnya</button>
              <button type="button" :disabled="weekOffset === 0" @click="weekOffset++">
                Berikutnya <ChevronRight :size="16" />
              </button>
            </div>
          </div>
          <div v-if="loading" class="petugas-slot-empty">Memuat jadwal…</div>
          <div v-else class="petugas-week-grid">
            <div
              v-for="day in weekDays"
              :key="day.date"
              class="petugas-week-day"
              :class="{ 'is-today': day.date === localDate() }"
            >
              <div class="petugas-week-day-head">
                <strong>{{ day.label }}</strong><small>{{ day.day }}</small>
              </div>
              <div class="petugas-week-slots">
                <button
                  v-for="slot in hours"
                  :key="slot"
                  type="button"
                  class="petugas-week-slot"
                  :class="entryAt(slot, weekRows[day.date] || []) ? 'is-booked' : 'is-free'"
                  :disabled="Boolean(entryAt(slot, weekRows[day.date] || []))"
                  :title="`${slot.slice(0, 5)} · ${entryAt(slot, weekRows[day.date] || []) ? statusLabel(entryAt(slot, weekRows[day.date] || [])!.status) : 'Klik untuk booking'}`"
                  :aria-label="`${day.date} ${slot.slice(0, 5)}`"
                  @click="openBooking(slot, day.date)"
                ></button>
              </div>
              <button type="button" @click="openDay(day.date)">Lihat hari</button>
            </div>
          </div>
          <p class="petugas-slot-legend"><i class="is-free"></i> Kosong <i class="is-booked"></i> Terisi</p>
        </section>

        <section v-if="mode === 'hari'" class="admin-panel admin-table-panel">
          <div class="admin-panel-heading">
            <div>
              <h2>Detail booking</h2>
              <p>{{ rows.length }} booking pada tanggal ini</p>
            </div>
          </div>
          <div class="admin-table-wrap">
            <table class="admin-table petugas-table">
              <thead>
                <tr>
                  <th>Jam mulai</th>
                  <th>Jam selesai</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, index) in rows" :key="`${row.jam_mulai}-${index}`">
                  <td>{{ String(row.jam_mulai).slice(0, 5) }}</td>
                  <td>{{ String(row.jam_selesai).slice(0, 5) }}</td>
                  <td>
                    <span class="petugas-status" :class="`status-${row.status}`">{{ statusLabel(row.status) }}</span>
                  </td>
                </tr>
                <tr v-if="!loading && !rows.length">
                  <td colspan="3" class="admin-table-empty">Belum ada booking pada tanggal ini.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
        <footer class="admin-page-footer">STRYNA Petugas · Jadwal lapangan</footer>
      </div>
    </main>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { CalendarDays, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-vue-next'
import PetugasSidebar from './PetugasSidebar.vue'
import {
  formatPetugasDate,
  getPetugasApiError,
  getPetugasFormOptions,
  getPetugasProfile,
  getPetugasSchedule,
  type PetugasFieldOption,
  type PetugasProfile,
} from '../services/petugasService'

type Slot = { jam_mulai: string; jam_selesai: string; status: string }

function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const router = useRouter()
const profile = ref<PetugasProfile | null>(null)
const fields = ref<PetugasFieldOption[]>([])
const rows = ref<Slot[]>([])
const weekRows = ref<Record<string, Slot[]>>({})
const loading = ref(true)
const error = ref('')
const mode = ref<'hari' | 'minggu'>('hari')
const weekOffset = ref(0)
const form = reactive({ lapangan_id: '', tanggal: localDate() })

const selectedField = computed(() => fields.value.find((field) => String(field.id) === form.lapangan_id))
const hours = computed(() => {
  if (!selectedField.value) return []
  const start = Number(String(selectedField.value.jam_buka).slice(0, 2))
  const end = Number(String(selectedField.value.jam_tutup).slice(0, 2))
  return Array.from({ length: Math.max(0, end - start) }, (_, index) => `${String(start + index).padStart(2, '0')}:00`)
})
const weekDays = computed(() => {
  const monday = new Date()
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) + weekOffset.value * 7)
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + index)
    return {
      date: localDate(date),
      label: new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(date),
      day: new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(date),
    }
  })
})
const weekLabel = computed(() => `${weekDays.value[0]?.day || ''} – ${weekDays.value[6]?.day || ''}`)
const occupiedCount = computed(() => rows.value.filter((entry) => entry.status !== 'dibatalkan').length)

function statusLabel(status: string) {
  return (
    (
      {
        menunggu_pembayaran: 'Menunggu pembayaran',
        dibayar: 'Dibayar',
        selesai: 'Selesai',
        dibatalkan: 'Dibatalkan',
      } as Record<string, string>
    )[status] || status
  )
}
function entryAt(slot: string, entries: Slot[]) {
  const start = Number(slot.slice(0, 2)) * 60
  return entries.find(
    (entry) =>
      entry.status !== 'dibatalkan' &&
      Number(String(entry.jam_mulai).slice(0, 2)) * 60 < start + 60 &&
      Number(String(entry.jam_selesai).slice(0, 2)) * 60 > start,
  )
}
function imageUrl(path: string | null | undefined) {
  return path ? (/^https?:\/\//i.test(path) ? path : `/uploads/${path.replace(/^\/+/, '')}`) : ''
}
function openDay(date: string) {
  form.tanggal = date
  mode.value = 'hari'
}
function openBooking(jamMulai: string, tanggal = form.tanggal) {
  if (!form.lapangan_id || !tanggal) return
  const jamSelesai = `${String(Number(jamMulai.slice(0, 2)) + 1).padStart(2, '0')}:00`
  const query = new URLSearchParams({
    lapangan_id: String(form.lapangan_id),
    tanggal,
    jam_mulai: jamMulai,
    jam_selesai: jamSelesai,
  })
  void router.push(`/petugas/booking/baru?${query}`)
}

async function loadDay() {
  if (!form.lapangan_id || !form.tanggal) {
    rows.value = []
    return
  }
  loading.value = true
  error.value = ''
  try {
    rows.value = await getPetugasSchedule(Number(form.lapangan_id), form.tanggal)
  } catch (cause) {
    error.value = getPetugasApiError(cause)
  } finally {
    loading.value = false
  }
}
async function loadWeek() {
  if (!form.lapangan_id) return
  loading.value = true
  error.value = ''
  try {
    const result = await Promise.all(
      weekDays.value.map(
        async (day) => [day.date, await getPetugasSchedule(Number(form.lapangan_id), day.date)] as const,
      ),
    )
    weekRows.value = Object.fromEntries(result)
  } catch (cause) {
    error.value = getPetugasApiError(cause)
  } finally {
    loading.value = false
  }
}
function reload() {
  if (mode.value === 'hari') return loadDay()
  return loadWeek()
}
async function init() {
  loading.value = true
  try {
    const [options, user] = await Promise.all([getPetugasFormOptions(), getPetugasProfile()])
    fields.value = options.lapangan
    profile.value = user
    if (!form.lapangan_id && fields.value[0]) form.lapangan_id = String(fields.value[0].id)
    if (form.lapangan_id) await loadDay()
  } catch (cause) {
    error.value = getPetugasApiError(cause)
  } finally {
    loading.value = false
  }
}

watch(
  () => [form.lapangan_id, form.tanggal],
  () => {
    if (form.lapangan_id && mode.value === 'hari') void loadDay()
  },
)
watch(mode, (value) => {
  if (value === 'hari') void loadDay()
  else void loadWeek()
})
watch(weekOffset, () => {
  if (mode.value === 'minggu') void loadWeek()
})
onMounted(init)
</script>
<style src="../../assets/css/petugas.css"></style>
<style scoped>
.petugas-view-tabs {
  display: flex;
  gap: 4px;
  padding: 3px;
  border: 1px solid var(--admin-line);
  border-radius: var(--radius);
  background: #fff;
}
.petugas-view-tabs button {
  min-height: 32px;
  padding: 0 12px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--admin-muted);
  font-family: var(--font-sans);
  font-size: var(--fs-sm);
  font-weight: var(--fw-medium);
  cursor: pointer;
}
.petugas-view-tabs button.is-active {
  background: var(--admin-aubergine);
  color: #fff;
}
.petugas-field-summary {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 14px;
  padding: 16px;
  border-radius: 12px;
}
.petugas-field-image {
  width: 116px;
  height: 92px;
  flex: none;
  border-radius: 10px;
  object-fit: cover;
  background: #f2edf0;
}
.petugas-field-image-empty {
  display: grid;
  place-items: center;
  color: var(--admin-muted);
  font-size: var(--fs-sm);
}
.petugas-field-copy {
  min-width: 0;
  flex: 1;
}
.petugas-field-badge {
  display: inline-block;
  padding: 3px 8px;
  border-radius: 999px;
  background: #f8eef3;
  color: var(--admin-mauve);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
}
.petugas-field-copy h2 {
  margin: 6px 0 4px;
  font-size: 17px;
  font-weight: var(--fw-bold);
}
.petugas-field-copy p {
  margin: 0;
  color: var(--admin-muted);
  font-size: var(--fs-sm);
}
.petugas-field-copy strong {
  display: block;
  margin-top: 6px;
  font-size: var(--fs-base);
}
.petugas-field-picker {
  display: grid;
  gap: 8px;
  min-width: 190px;
}
.petugas-field-picker label {
  display: grid;
  gap: 4px;
  color: var(--admin-muted);
  font-size: var(--fs-sm);
}
.petugas-slot-panel {
  margin-bottom: 14px;
  border-radius: 12px;
}
.petugas-slot-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 9px;
}
.petugas-slot {
  width: 100%;
  padding: 11px;
  display: grid;
  gap: 3px;
  border: 1px solid var(--admin-line);
  border-radius: 9px;
  background: #fff;
  color: inherit;
  font-family: var(--font-sans);
  text-align: left;
  cursor: pointer;
}
.petugas-slot:disabled {
  cursor: default;
}
.petugas-slot.is-free {
  border-color: #dceee5;
  background: #f6fcf9;
}
.petugas-slot.is-free:hover:not(:disabled) {
  border-color: #79b79b;
  background: #edfaf3;
}
.petugas-slot.is-booked {
  border-color: #ecd3df;
  background: #fdf5f9;
}
.petugas-slot strong {
  font-size: var(--fs-md);
  font-weight: var(--fw-bold);
}
.petugas-slot span {
  color: var(--admin-muted);
  font-size: var(--fs-xs);
}
.petugas-slot small {
  margin-top: 4px;
  font-size: var(--fs-sm);
  font-weight: var(--fw-medium);
}
.petugas-slot.is-free small {
  color: #4b987b;
}
.petugas-slot.is-booked small {
  color: var(--admin-mauve);
}
.petugas-slot-empty {
  padding: 22px;
  color: var(--admin-muted);
  text-align: center;
}
.petugas-week-nav {
  display: flex;
  gap: 6px;
}
.petugas-week-nav button {
  min-height: 34px;
  padding: 0 10px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--admin-line);
  border-radius: var(--radius);
  background: #fff;
  color: var(--admin-ink);
  font-family: var(--font-sans);
  font-size: var(--fs-sm);
  cursor: pointer;
}
.petugas-week-nav button:disabled {
  opacity: 0.5;
  cursor: default;
}
.petugas-week-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 8px;
}
.petugas-week-day {
  padding: 10px;
  display: grid;
  gap: 8px;
  border: 1px solid var(--admin-line);
  border-radius: 10px;
  background: #fff;
}
.petugas-week-day.is-today {
  border-color: var(--admin-mauve);
  box-shadow: 0 0 0 2px #f8eef3;
}
.petugas-week-day-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px;
}
.petugas-week-day-head strong {
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}
.petugas-week-day-head small {
  color: var(--admin-muted);
  font-size: var(--fs-xs);
}
.petugas-week-slots {
  display: grid;
  gap: 3px;
}
.petugas-week-slots .petugas-week-slot {
  width: 100%;
  height: 12px;
  min-height: 0;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: #dceee5;
  cursor: pointer;
}
.petugas-week-slots .petugas-week-slot.is-free:hover {
  background: #79b79b;
}
.petugas-week-slots .petugas-week-slot.is-booked {
  background: #b7829b;
  cursor: default;
}
.petugas-week-day button {
  min-height: 30px;
  border: 1px solid var(--admin-line);
  border-radius: 6px;
  background: #fff;
  color: var(--admin-mauve);
  font-family: var(--font-sans);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  cursor: pointer;
}
.petugas-slot-legend {
  margin: 12px 0 0;
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--admin-muted);
  font-size: var(--fs-sm);
}
.petugas-slot-legend i {
  width: 12px;
  height: 12px;
  margin-left: 8px;
  border-radius: 4px;
}
.petugas-slot-legend i.is-free {
  margin-left: 0;
  background: #dceee5;
}
.petugas-slot-legend i.is-booked {
  background: #b7829b;
}
@media (max-width: 900px) {
  .petugas-field-summary {
    align-items: flex-start;
    flex-wrap: wrap;
  }
  .petugas-week-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
