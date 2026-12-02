<template>
  <div class="admin-shell user-shell">
    <PenyewaSidebar />
    <main class="admin-main">
      <header class="admin-topbar">
        <div class="admin-breadcrumb">Penyewa <span>/</span> Jadwal lapangan</div>
        <div class="admin-profile">
          <strong class="admin-profile-name">{{ profile?.nama || 'Penyewa' }}</strong><span>{{ profile?.email || profile?.username || 'penyewa' }}</span>
        </div>
      </header>
      <div class="admin-content">
        <div class="admin-page-heading">
          <div>
            <h1>Jadwal lapangan</h1>
            <p>Pilih waktu terbaik, siapkan permainan terbaik.</p>
          </div>
          <button class="admin-secondary-button" type="button" @click="router.push('/penyewa/booking')">
            Booking saya
          </button>
        </div>
        <div v-if="error" class="admin-alert" role="alert">{{ error }}</div>
        <section v-if="field" class="admin-panel user-field-summary">
          <img v-if="field.gambar" class="user-field-image" :src="imageUrl(field.gambar)" :alt="field.nama" />
          <div v-else class="user-field-image user-field-image-empty">Foto lapangan</div>
          <div class="user-field-description">
            <span class="user-profile-badge">{{ field.jenis_nama }}</span>
            <h2>{{ field.nama }}</h2>
            <p>{{ field.deskripsi || 'Pilih jadwal bermain yang sesuai.' }}</p>
            <strong v-if="startingPrice">Mulai {{ formatPenyewaMoney(startingPrice) }} / jam</strong><strong v-else>Tarif belum tersedia</strong>
            <p>
              Jam operasional {{ String(field.jam_buka).slice(0, 5) }}–{{ String(field.jam_tutup).slice(0, 5) }} · Lampu
              mulai {{ String(field.jam_mulai_lampu).slice(0, 5) }}
            </p>
          </div>
          <div class="user-picker">
            <label
              >Lapangan<select v-model="form.lapangan_id">
                <option v-for="item in fields" :key="item.id" :value="String(item.id)">{{ item.nama }}</option>
              </select></label><label
              >Tanggal<input v-model="form.tanggal" type="date" :min="localDate()" @change="clearSelection" /></label
            >
          </div>
        </section>
        <div class="user-view-tabs">
          <button type="button" :class="{ 'is-active': mode === 'hari' }" @click="mode = 'hari'">Harian</button><button type="button" :class="{ 'is-active': mode === 'minggu' }" @click="mode = 'minggu'">Mingguan</button>
        </div>
        <section class="admin-panel">
          <div class="user-section-heading">
            <div>
              <h2>{{ mode === 'hari' ? 'Jadwal hari ini' : 'Jadwal mingguan' }}</h2>
              <p>
                {{
                  mode === 'hari'
                    ? 'Pilih satu atau beberapa jam berurutan.'
                    : 'Klik jam kosong pada hari mana pun untuk memilih jadwal.'
                }}
              </p>
            </div>
            <div class="user-legend">
              <span><i />Kosong</span><span><i class="legend-booked" />Terisi</span><span><i class="legend-selected" />Dipilih</span>
            </div>
          </div>
          <div v-if="loading" class="admin-empty-page">Memuat jadwal…</div>
          <template v-else-if="mode === 'hari'"><div class="user-time-grid">
              <button
                v-for="hour in hours"
                :key="hour"
                class="user-time-slot"
                :class="{ 'is-booked': hasBooking(hour), 'is-picked': isSelected(hour) }"
                :disabled="hasBooking(hour)"
                type="button"
                @click="pickSlot(hour)"
              >
                <strong>{{ hour }}–{{ `${String(Number(hour.slice(0, 2)) + 1).padStart(2, '0')}:00` }}</strong><small>{{
                  hasBooking(hour)
                    ? 'Terisi'
                    : isSelected(hour)
                      ? 'Dipilih'
                      : formatPenyewaMoney(rateFor(hour, form.tanggal))
                }}</small>
              </button>
            </div></template><template v-else><div class="user-week-controls">
              <button class="admin-month" type="button" @click="weekOffset--">
                <ChevronLeft :size="15" /> Minggu lalu</button><strong>{{ weekLabel }}</strong><button class="admin-month" type="button" @click="weekOffset++">
                Minggu depan <ChevronRight :size="15" />
              </button>
            </div>
            <div class="user-week-table-wrap">
              <div class="user-week-table">
                <div class="user-week-cell is-head">Jam</div>
                <div v-for="day in weekDays" :key="day.date" class="user-week-cell is-head">
                  {{ day.label }} {{ day.day }}
                </div>
                <template v-for="hour in hours" :key="hour"><div class="user-week-cell is-hour">{{ hour }}</div>
                  <div v-for="day in weekDays" :key="`${day.date}-${hour}`" class="user-week-cell">
                    <button
                      type="button"
                      :class="
                        hasBooking(hour, weekSchedules[day.date] || [])
                          ? 'is-booked'
                          : isSelected(hour, day.date)
                            ? 'is-picked'
                            : 'is-open'
                      "
                      :disabled="hasBooking(hour, weekSchedules[day.date] || [])"
                      :aria-label="`${day.date} ${hour}`"
                      @click="pickSlot(hour, day.date)"
                    >
                      {{
                        hasBooking(hour, weekSchedules[day.date] || [])
                          ? 'Terisi'
                          : formatPenyewaMoney(rateFor(hour, day.date))
                      }}
                    </button>
                  </div></template
                >
              </div>
            </div></template
          >
          <div v-if="selectedStart" class="user-selection-bar">
            <div>
              <strong>{{ formatPenyewaDate(form.tanggal) }} · {{ field?.nama }}</strong>
              <p>
                {{ selectedStart }}–{{ selectedEnd }} · {{ bookingHours.length }} jam · Total
                {{ formatPenyewaMoney(selectedPrice) }}
              </p>
            </div>
            <button class="admin-primary-button" type="button" @click="beginBooking()">
              Lanjut booking <ChevronRight :size="15" />
            </button>
          </div>
        </section>
        <footer class="admin-page-footer">STRYNA · Jadwal lapangan</footer>
      </div>
    </main>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import PenyewaSidebar from './PenyewaSidebar.vue'
import {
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
function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
const router = useRouter(),
  profile = ref<PenyewaProfile | null>(null),
  fields = ref<PenyewaField[]>([]),
  tariffs = ref<PenyewaTariff[]>([]),
  schedule = ref<PenyewaScheduleEntry[]>([]),
  weekSchedules = ref<Record<string, PenyewaScheduleEntry[]>>({}),
  loading = ref(true),
  error = ref(''),
  mode = ref<'hari' | 'minggu'>('hari'),
  weekOffset = ref(0),
  selectedStart = ref(''),
  selectedEnd = ref('')
const form = reactive({ lapangan_id: '', tanggal: localDate() })
const field = computed(() => fields.value.find((item) => String(item.id) === form.lapangan_id))
const hours = computed(() => {
  if (!field.value) return []
  const start = Number(String(field.value.jam_buka).slice(0, 2)),
    end = Number(String(field.value.jam_tutup).slice(0, 2))
  return Array.from({ length: Math.max(0, end - start) }, (_, i) => `${String(start + i).padStart(2, '0')}:00`)
})
const selectedRates = computed(() =>
  tariffs.value.filter((rate) => Number(rate.lapangan_id) === Number(form.lapangan_id)),
)
const startingPrice = computed(() => {
  const prices = selectedRates.value.map((rate) => Number(rate.harga_per_jam) || 0).filter((price) => price > 0)
  return prices.length ? Math.min(...prices) : 0
})
const weekDays = computed(() => {
  const now = new Date(),
    monday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) + weekOffset.value * 7)
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + i)
    return {
      date: localDate(date),
      label: new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(date),
      day: new Intl.DateTimeFormat('id-ID', { day: 'numeric' }).format(date),
    }
  })
})
const weekLabel = computed(() =>
  weekDays.value.length
    ? `${formatPenyewaDate(weekDays.value[0]!.date)} – ${formatPenyewaDate(weekDays.value[6]!.date)}`
    : '',
)
const bookingHours = computed(() =>
  selectedStart.value && selectedEnd.value
    ? hours.value.filter((hour) => hour >= selectedStart.value && hour < selectedEnd.value)
    : [],
)
const selectedPrice = computed(() => bookingHours.value.reduce((sum, hour) => sum + rateFor(hour, form.tanggal), 0))
function rateFor(hour: string, date: string) {
  const weekday = new Date(`${date}T12:00:00`).getDay(),
    type = weekday === 0 || weekday === 6 ? 'weekend' : 'weekday',
    lamp = Number(hour.slice(0, 2)) >= Number(String(field.value?.jam_mulai_lampu || '17:00').slice(0, 2)) ? 1 : 0
  const match = selectedRates.value.find(
    (rate) => rate.tipe_hari === type && (Number(rate.pakai_lampu) === 1) === Boolean(lamp),
  )
  return Number(match?.harga_per_jam) || 0
}
function hasBooking(slot: string, entries = schedule.value) {
  const start = Number(slot.slice(0, 2)) * 60
  return entries.some(
    (entry) =>
      entry.status !== 'dibatalkan' &&
      Number(String(entry.jam_mulai).slice(0, 2)) * 60 < start + 60 &&
      Number(String(entry.jam_selesai).slice(0, 2)) * 60 > start,
  )
}
function nextHour(hour: string) {
  return `${String(Number(hour.slice(0, 2)) + 1).padStart(2, '0')}:00`
}
function clearSelection() {
  selectedStart.value = ''
  selectedEnd.value = ''
}
function pickSlot(hour: string, date = form.tanggal) {
  const entries = date === form.tanggal ? schedule.value : weekSchedules.value[date] || []
  if (!field.value || hasBooking(hour, entries)) return
  if (date !== form.tanggal) {
    form.tanggal = date
    clearSelection()
  }
  if (!selectedStart.value) {
    selectedStart.value = hour
    selectedEnd.value = nextHour(hour)
    return
  }
  const start = Number(selectedStart.value.slice(0, 2)),
    clicked = Number(hour.slice(0, 2)),
    end = Number(selectedEnd.value.slice(0, 2))
  if (hour === selectedStart.value) {
    clearSelection()
    return
  }
  if (clicked === end) {
    const blocked = hours.value.some(
      (slot) =>
        Number(slot.slice(0, 2)) >= start &&
        Number(slot.slice(0, 2)) <= clicked &&
        hasBooking(slot, entries),
    )
    if (blocked) {
      selectedStart.value = hour
      selectedEnd.value = nextHour(hour)
    } else selectedEnd.value = nextHour(hour)
    return
  }
  if (clicked < end && clicked > start) {
    selectedEnd.value = `${String(clicked).padStart(2, '0')}:00`
    return
  }
  selectedStart.value = hour
  selectedEnd.value = nextHour(hour)
}
function isSelected(hour: string, date = form.tanggal) {
  return (
    date === form.tanggal &&
    Boolean(selectedStart.value && selectedEnd.value && hour >= selectedStart.value && hour < selectedEnd.value)
  )
}
function imageUrl(path: string | null) {
  return path ? (/^https?:\/\//i.test(path) ? path : `/uploads/${path.replace(/^\/+/, '')}`) : ''
}
async function loadDay() {
  if (!form.lapangan_id || !form.tanggal) return
  loading.value = true
  error.value = ''
  try {
    schedule.value = await getPenyewaSchedule(Number(form.lapangan_id), form.tanggal)
  } catch (cause) {
    error.value = getPenyewaError(cause)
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
        async (day) => [day.date, await getPenyewaSchedule(Number(form.lapangan_id), day.date)] as const,
      ),
    )
    weekSchedules.value = Object.fromEntries(result)
  } catch (cause) {
    error.value = getPenyewaError(cause)
  } finally {
    loading.value = false
  }
}
async function loadBase() {
  loading.value = true
  error.value = ''
  try {
    const [options, user] = await Promise.all([getPenyewaOptions(), getPenyewaProfile()])
    fields.value = options.lapangan
    tariffs.value = options.tarif
    profile.value = user
    if (!form.lapangan_id && fields.value[0]) form.lapangan_id = String(fields.value[0].id)
  } catch (cause) {
    error.value = getPenyewaError(cause)
  } finally {
    if (!form.lapangan_id) loading.value = false
  }
}
function beginBooking(hour = selectedStart.value, end = selectedEnd.value || nextHour(hour), date = form.tanggal) {
  if (!field.value || !hour || !end) return
  const query = new URLSearchParams({
    lapangan_id: String(field.value.id),
    tanggal: date,
    jam_mulai: hour,
    jam_selesai: end,
  })
  void router.push(`/penyewa/booking/baru?${query}`)
}
watch(
  () => form.lapangan_id,
  () => {
    clearSelection()
    if (mode.value === 'hari') void loadDay()
    else void loadWeek()
  },
)
watch(
  () => form.tanggal,
  () => {
    if (mode.value === 'hari') void loadDay()
  },
)
watch(mode, (value) => {
  if (value === 'hari') void loadDay()
  else void loadWeek()
})
watch(weekOffset, () => {
  if (mode.value === 'minggu') void loadWeek()
})
onMounted(loadBase)
</script>
<style src="../../assets/css/user.css"></style>
