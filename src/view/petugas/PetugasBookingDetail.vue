<template>
  <div class="admin-shell petugas-shell">
    <PetugasSidebar />
    <main class="admin-main">
      <header class="admin-topbar">
        <div class="admin-breadcrumb">Petugas <span>/</span> Daftar booking <span>/</span> Detail</div>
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
            <h1>Detail booking</h1>
            <p>Kelola pembayaran dan status penyewaan.</p>
          </div>
          <button class="admin-month" type="button" @click="load" :disabled="loading">
            <RefreshCw :size="15" /> Muat ulang
          </button>
        </div>
        <div v-if="error" class="admin-alert" role="alert">{{ error }}</div>
        <div v-if="notice" class="admin-notice" role="status">{{ notice }}</div>
        <div v-if="loading" class="admin-panel admin-empty-page">Memuat detail booking…</div>
        <template v-else-if="booking"><div class="petugas-detail-grid">
            <section class="admin-panel">
              <div class="admin-panel-heading">
                <div>
                  <span class="petugas-status" :class="`status-${booking.status}`">{{
                    statusLabel(booking.status)
                  }}</span>
                  <h2 class="petugas-detail-code">{{ booking.kode_booking }}</h2>
                  <p>Dibuat melalui sistem STRYNA.</p>
                </div>
              </div>
              <dl class="petugas-detail-list">
                <div>
                  <dt>Penyewa</dt>
                  <dd>{{ booking.penyewa_nama }}</dd>
                </div>
                <div>
                  <dt>Username</dt>
                  <dd>{{ booking.penyewa_username }}</dd>
                </div>
                <div v-if="booking.no_hp">
                  <dt>Nomor HP</dt>
                  <dd>{{ booking.no_hp }}</dd>
                </div>
                <div>
                  <dt>Lapangan</dt>
                  <dd>{{ booking.lapangan_nama }} · {{ booking.jenis_lapangan }}</dd>
                </div>
                <div>
                  <dt>Tanggal</dt>
                  <dd>{{ formatPetugasDate(String(booking.tanggal)) }}</dd>
                </div>
                <div>
                  <dt>Waktu</dt>
                  <dd>{{ String(booking.jam_mulai).slice(0, 5) }}–{{ String(booking.jam_selesai).slice(0, 5) }}</dd>
                </div>
                <div>
                  <dt>Durasi</dt>
                  <dd>{{ booking.durasi_jam }} jam</dd>
                </div>
              </dl>
              <div class="petugas-detail-total">
                <span>Total pembayaran</span><strong>{{ formatPetugasMoney(booking.total_biaya) }}</strong>
              </div>
            </section>
            <aside class="admin-panel">
              <div class="admin-panel-heading">
                <div>
                  <h2>Tindakan booking</h2>
                  <p>Pilih tindakan sesuai status pembayaran.</p>
                </div>
              </div>
              <div v-if="booking.status === 'menunggu_pembayaran'" class="petugas-action-buttons">
                <button class="admin-primary-button" type="button" @click="pending = 'bayar'">
                  <Check :size="16" /> Konfirmasi pembayaran</button><button class="admin-secondary-button danger-outline" type="button" @click="pending = 'batal'">
                  Batalkan booking
                </button>
              </div>
              <div v-else-if="booking.status === 'dibayar'" class="petugas-action-buttons">
                <button class="admin-primary-button" type="button" @click="pending = 'selesai'">
                  <Check :size="16" /> Tandai selesai</button><button class="admin-secondary-button danger-outline" type="button" @click="pending = 'batal'">
                  Batalkan booking
                </button>
              </div>
              <p v-else class="petugas-form-hint">Tidak ada tindakan yang tersedia untuk status booking ini.</p>
              <div class="petugas-receipt-action">
                <strong>Bukti booking</strong>
                <button class="admin-secondary-button" type="button" @click="downloadPdf">
                  <Download :size="16" /> Unduh bukti PDF
                </button>
                <small>Bukti dapat dicetak atau dibagikan kepada penyewa.</small>
              </div>
            </aside>
          </div></template><AdminModal v-if="pending" :title="dialog.title" :description="dialog.text" @close="pending = null"><div class="petugas-confirm-actions">
            <button class="admin-secondary-button" type="button" @click="pending = null">Kembali</button><button class="admin-primary-button" type="button" :disabled="saving" @click="applyAction">
              {{ saving ? 'Memproses…' : dialog.button }}
            </button>
          </div></AdminModal
        >
        <footer class="admin-page-footer">STRYNA Petugas · Detail booking</footer>
      </div>
    </main>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ArrowLeft, Check, Download, RefreshCw } from 'lucide-vue-next'
import { useRoute, useRouter } from 'vue-router'
import PetugasSidebar from './PetugasSidebar.vue'
import AdminModal from '../admin/AdminModal.vue'
import {
  cancelPetugasBooking,
  completePetugasBooking,
  confirmPetugasPayment,
  formatPetugasDate,
  formatPetugasMoney,
  getPetugasApiError,
  getPetugasBooking,
  getPetugasProfile,
  type PetugasBooking,
  type PetugasProfile,
} from '../services/petugasService'
import { downloadReceiptPdf } from '../services/receiptPdf'
const route = useRoute(),
  router = useRouter(),
  booking = ref<PetugasBooking | null>(null),
  profile = ref<PetugasProfile | null>(null),
  loading = ref(true),
  saving = ref(false),
  error = ref(''),
  notice = ref(''),
  pending = ref<'bayar' | 'batal' | 'selesai' | null>(null)
const id = computed(() => Number(route.params.id)),
  dialog = computed(
    () =>
      ({
        bayar: {
          title: 'Konfirmasi pembayaran?',
          text: 'Status booking akan diubah menjadi dibayar.',
          button: 'Konfirmasi pembayaran',
        },
        batal: {
          title: 'Batalkan booking?',
          text: 'Booking ini akan dibatalkan dan tidak dapat dipulihkan.',
          button: 'Batalkan booking',
        },
        selesai: {
          title: 'Tandai booking selesai?',
          text: 'Pastikan penggunaan lapangan sudah berakhir.',
          button: 'Tandai selesai',
        },
      })[pending.value || 'bayar'],
  )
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
async function load() {
  loading.value = true
  error.value = ''
  try {
    ;[booking.value, profile.value] = await Promise.all([getPetugasBooking(id.value), getPetugasProfile()])
  } catch (cause) {
    error.value = getPetugasApiError(cause)
  } finally {
    loading.value = false
  }
}
async function applyAction() {
  if (!booking.value || !pending.value) return
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    const result =
      pending.value === 'bayar'
        ? await confirmPetugasPayment(booking.value.id)
        : pending.value === 'batal'
          ? await cancelPetugasBooking(booking.value.id)
          : await completePetugasBooking(booking.value.id)
    notice.value = result.message || 'Status booking diperbarui.'
    pending.value = null
    await load()
  } catch (cause) {
    error.value = getPetugasApiError(cause)
  } finally {
    saving.value = false
  }
}
function downloadPdf() {
  if (!booking.value) return
  downloadReceiptPdf({
    kode_booking: booking.value.kode_booking,
    nama_penyewa: booking.value.penyewa_nama,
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
<style src="../../assets/css/petugas.css"></style>
