<template>
  <div class="admin-shell user-shell">
    <PenyewaSidebar />
    <main class="admin-main">
      <header class="admin-topbar">
        <div class="admin-breadcrumb">Penyewa <span>/</span> Bukti booking</div>
        <div class="admin-profile">
          <strong class="admin-profile-name">{{ profile?.nama || 'Penyewa' }}</strong><span>{{ profile?.email || profile?.username || 'penyewa' }}</span>
        </div>
      </header>
      <div class="admin-content">
        <div class="admin-page-heading">
          <div>
            <h1>Bukti booking</h1>
            <p>Simpan bukti dan tunjukkan saat datang.</p>
          </div>
          <div class="user-receipt-actions">
            <button class="admin-primary-button" type="button" @click="downloadPdf">
              <Download :size="15" /> Unduh PDF</button><button class="admin-secondary-button" type="button" @click="printReceipt">Cetak</button>
          </div>
        </div>
        <div v-if="error" class="admin-alert" role="alert">{{ error }}</div>
        <div v-if="loading" class="admin-panel admin-empty-page">Memuat bukti booking…</div>
        <template v-else-if="booking"><article class="user-receipt">
            <div class="user-receipt-brand"><strong>STRYNA</strong><span>BUKTI BOOKING</span></div>
            <span class="user-status" :class="`status-${booking.status}`">{{ statusLabel(booking.status) }}</span>
            <h2 class="user-receipt-code">{{ booking.kode_booking }}</h2>
            <p class="user-help-text">
              Dibuat
              {{
                booking.created_at
                  ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(
                      new Date(booking.created_at),
                    )
                  : 'melalui STRYNA'
              }}
            </p>
            <dl class="user-receipt-details">
              <div>
                <dt>Penyewa</dt>
                <dd>{{ profile?.nama }}</dd>
              </div>
              <div>
                <dt>Lapangan</dt>
                <dd>{{ booking.lapangan_nama }} · {{ booking.jenis_lapangan }}</dd>
              </div>
              <div>
                <dt>Tanggal bermain</dt>
                <dd>{{ formatPenyewaDate(String(booking.tanggal)) }}</dd>
              </div>
              <div>
                <dt>Waktu bermain</dt>
                <dd>
                  {{ String(booking.jam_mulai).slice(0, 5) }}–{{ String(booking.jam_selesai).slice(0, 5) }} WIB ({{
                    booking.durasi_jam
                  }}
                  jam)
                </dd>
              </div>
            </dl>
            <div class="user-receipt-total">
              <span>Total biaya</span><strong>{{ formatPenyewaMoney(booking.total_biaya) }}</strong>
            </div>
            <p class="user-alert-info">
              Bukti ini belum menjadi tanda lunas. Pembayaran diverifikasi oleh petugas lapangan.
            </p>
          </article>
          <div class="user-receipt-bottom">
            <button class="admin-back-link" type="button" @click="router.push('/penyewa/booking')">
              <ArrowLeft :size="15" /> Kembali ke booking saya</button><RouterLink class="user-inline-link" :to="`/penyewa/booking/${booking.id}`"
              >Lihat status booking</RouterLink
            >
          </div></template
        >
        <footer class="admin-page-footer">STRYNA · Bukti booking</footer>
      </div>
    </main>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ArrowLeft, Download, RefreshCw } from 'lucide-vue-next'
import { useRoute, useRouter } from 'vue-router'
import PenyewaSidebar from './PenyewaSidebar.vue'
import {
  formatPenyewaDate,
  formatPenyewaMoney,
  getPenyewaBooking,
  getPenyewaError,
  getPenyewaProfile,
  type PenyewaBooking,
  type PenyewaProfile,
} from '../services/penyewaService'
import { downloadReceiptPdf } from '../services/receiptPdf'
const route = useRoute(),
  router = useRouter(),
  booking = ref<PenyewaBooking | null>(null),
  profile = ref<PenyewaProfile | null>(null),
  loading = ref(true),
  error = ref('')
const id = computed(() => Number(route.params.id))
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
function printReceipt() {
  window.print()
}
function downloadPdf() {
  if (!booking.value) return
  downloadReceiptPdf({
    kode_booking: booking.value.kode_booking,
    nama_penyewa: profile.value?.nama || 'Penyewa',
    lapangan_nama: booking.value.lapangan_nama,
    jenis_lapangan: booking.value.jenis_lapangan,
    tanggal: String(booking.value.tanggal),
    jam_mulai: String(booking.value.jam_mulai),
    jam_selesai: String(booking.value.jam_selesai),
    durasi_jam: booking.value.durasi_jam,
    total_biaya: booking.value.total_biaya,
    status: booking.value.status,
  })
}
onMounted(load)
</script>
<style src="../../assets/css/user.css"></style>
