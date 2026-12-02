<template>
  <div class="admin-shell user-shell">
    <PenyewaSidebar />
    <main class="admin-main">
      <header class="admin-topbar">
        <div class="admin-breadcrumb">Penyewa <span>/</span> Status booking</div>
        <div class="admin-profile">
          <strong class="admin-profile-name">{{ profile?.nama || 'Penyewa' }}</strong><span>{{ profile?.email || profile?.username || 'penyewa' }}</span>
        </div>
      </header>
      <div class="admin-content">
        <button class="admin-back-link" type="button" @click="router.push('/penyewa/booking')">
          <ArrowLeft :size="15" /> Kembali ke booking saya
        </button>
        <div class="admin-page-heading">
          <div>
            <h1>Status booking</h1>
            <p>Informasi ketersediaan dan pembatalan booking.</p>
          </div>
          <button class="admin-month" type="button" @click="load" :disabled="loading">
            <RefreshCw :size="15" /> Muat ulang
          </button>
        </div>
        <div v-if="error" class="admin-alert" role="alert">{{ error }}</div>
        <div v-if="notice" class="admin-notice" role="status">{{ notice }}</div>
        <div v-if="loading" class="admin-panel admin-empty-page">Memuat status booking…</div>
        <template v-else-if="booking"><div class="user-status-layout">
            <section class="admin-panel user-cancel-card">
              <span class="user-status" :class="`status-${booking.status}`">{{ statusLabel(booking.status) }}</span>
              <h2>
                {{
                  booking.status === 'dibatalkan'
                    ? 'Booking dibatalkan'
                    : booking.status === 'menunggu_pembayaran'
                      ? 'Menunggu konfirmasi pembayaran'
                      : 'Jadwal booking tersedia'
                }}
              </h2>
              <p>
                {{ booking.kode_booking }} · {{ booking.lapangan_nama }} ·
                {{ formatPenyewaDate(String(booking.tanggal)) }}
              </p>
              <p>
                {{ String(booking.jam_mulai).slice(0, 5) }}–{{ String(booking.jam_selesai).slice(0, 5) }} ·
                {{ booking.durasi_jam }} jam · {{ formatPenyewaMoney(booking.total_biaya) }}
              </p>
              <p v-if="booking.status === 'menunggu_pembayaran'" class="user-alert-info">
                Booking aktif dan menunggu pembayaran. Kamu dapat membatalkan booking selama status ini belum berubah.
              </p>
              <p v-else-if="booking.status === 'dibatalkan'" class="user-alert-info">
                Jadwal ini sudah dibatalkan dan tidak lagi menahan ketersediaan lapangan.
              </p>
              <p v-else class="user-alert-info">
                Status booking telah diperbarui oleh petugas. Pembatalan mandiri tidak tersedia pada status ini.
              </p>
              <button
                v-if="canCancel"
                class="admin-primary-button user-danger-action"
                type="button"
                @click="cancelPrompt = true"
              >
                <XCircle :size="15" /> Ya, batalkan booking</button><button v-else class="admin-secondary-button" type="button" @click="router.push('/penyewa/jadwal')">
                Pilih jadwal lain</button><RouterLink class="user-inline-link" :to="`/penyewa/booking/${booking.id}/bukti`"><FileText :size="15" /> Lihat bukti booking</RouterLink
              >
            </section>
            <section class="admin-panel">
              <div class="admin-panel-heading">
                <div>
                  <h2>Status di setiap langkah</h2>
                  <p>Perubahan status disinkronkan dengan database.</p>
                </div>
              </div>
              <ol class="user-timeline">
                <li
                  v-for="(step, index) in timeline"
                  :key="step.title"
                  :class="{
                    'is-done': step.done,
                    'is-current':
                      index === timeline.findIndex((item) => !item.done) && booking?.status !== 'dibatalkan',
                  }"
                >
                  <i>{{ index + 1 }}</i>
                  <div>
                    <strong>{{ step.title }}</strong>
                    <p>{{ step.detail }}</p>
                  </div>
                </li>
                <li v-if="booking.status === 'dibatalkan'" class="is-cancelled">
                  <i>×</i>
                  <div>
                    <strong>Booking dibatalkan</strong>
                    <p>Slot waktu telah tersedia kembali.</p>
                  </div>
                </li>
              </ol>
            </section>
          </div></template
        >
        <footer class="admin-page-footer">STRYNA · Status booking</footer>
      </div>
    </main>
    <AdminModal
      v-if="cancelPrompt"
      title="Batalkan booking ini?"
      description="Pembatalan akan langsung mengubah status booking."
      @close="cancelPrompt = false"><p class="user-help-text">
        {{ booking?.kode_booking }} · {{ booking?.lapangan_nama }} ·
        {{ booking ? formatPenyewaDate(String(booking.tanggal)) : '' }}
      </p>
      <div class="logout-modal-actions">
        <button class="admin-secondary-button" type="button" :disabled="saving" @click="cancelPrompt = false">
          Jangan batalkan</button><button class="admin-primary-button user-danger-action" type="button" :disabled="saving" @click="cancel">
          {{ saving ? 'Membatalkan…' : 'Ya, batalkan' }}
        </button>
      </div></AdminModal
    >
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ArrowLeft, FileText, RefreshCw, XCircle } from 'lucide-vue-next'
import { useRoute, useRouter } from 'vue-router'
import PenyewaSidebar from './PenyewaSidebar.vue'
import AdminModal from '../admin/AdminModal.vue'
import {
  cancelPenyewaBooking,
  formatPenyewaDate,
  formatPenyewaMoney,
  getPenyewaBooking,
  getPenyewaError,
  getPenyewaProfile,
  type PenyewaBooking,
  type PenyewaProfile,
} from '../services/penyewaService'
const route = useRoute(),
  router = useRouter(),
  booking = ref<PenyewaBooking | null>(null),
  profile = ref<PenyewaProfile | null>(null),
  loading = ref(true),
  saving = ref(false),
  error = ref(''),
  notice = ref(''),
  cancelPrompt = ref(false)
const id = computed(() => Number(route.params.id)),
  canCancel = computed(() => booking.value?.status === 'menunggu_pembayaran')
const timeline = computed(() => [
  { title: 'Booking tersimpan', detail: 'Booking diterima dan menunggu pembayaran.', done: true },
  {
    title: 'Pembayaran dikonfirmasi',
    detail: 'Petugas mengonfirmasi pembayaran booking.',
    done: ['dibayar', 'selesai'].includes(booking.value?.status || ''),
  },
  { title: 'Penyewaan selesai', detail: 'Jadwal bermain telah selesai.', done: booking.value?.status === 'selesai' },
])
function statusLabel(status: string) {
  return (
    (
      {
        menunggu_pembayaran: 'Menunggu pembayaran',
        dibayar: 'Dikonfirmasi',
        selesai: 'Selesai',
        dibatalkan: 'Dibatalkan',
      } as Record<string, string>
    )[status] || status
  )
}
async function load() {
  loading.value = true
  error.value = ''
  try {
    ;[booking.value, profile.value] = await Promise.all([getPenyewaBooking(id.value), getPenyewaProfile()])
  } catch (cause) {
    error.value = getPenyewaError(cause)
  } finally {
    loading.value = false
  }
}
async function cancel() {
  if (!booking.value) return
  saving.value = true
  error.value = ''
  try {
    const result = await cancelPenyewaBooking(booking.value.id)
    notice.value = result.message || 'Booking berhasil dibatalkan.'
    cancelPrompt.value = false
    await load()
  } catch (cause) {
    error.value = getPenyewaError(cause)
  } finally {
    saving.value = false
  }
}
onMounted(load)
</script>
<style src="../../assets/css/user.css"></style>
