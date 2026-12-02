import { createRouter, createWebHistory } from 'vue-router'
import AuthView from './view/auth/AuthView.vue'
import AdminDashboard from './view/admin/AdminDashboard.vue'
import AdminFieldTypes from './view/admin/AdminFieldTypes.vue'
import AdminTariffs from './view/admin/AdminTariffs.vue'
import AdminUsers from './view/admin/AdminUsers.vue'
import AdminFields from './view/admin/AdminFields.vue'
import AdminRevenue from './view/admin/AdminRevenue.vue'
import AdminAuditLog from './view/admin/AdminAuditLog.vue'
import PetugasBookings from './view/petugas/PetugasBookings.vue'
import PetugasBookingDetail from './view/petugas/PetugasBookingDetail.vue'
import PetugasBookingCreate from './view/petugas/PetugasBookingCreate.vue'
import PetugasSchedule from './view/petugas/PetugasSchedule.vue'
import PenyewaBookings from './view/user/PenyewaBookings.vue'
import PenyewaSchedule from './view/user/PenyewaSchedule.vue'
import PenyewaBookingCreate from './view/user/PenyewaBookingCreate.vue'
import PenyewaBookingStatus from './view/user/PenyewaBookingStatus.vue'
import PenyewaBookingReceipt from './view/user/PenyewaBookingReceipt.vue'
import { verifySession } from './view/services/session'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: AuthView },
    { path: '/admin', redirect: '/admin/dashboard' },
    { path: '/admin/dashboard', component: AdminDashboard, meta: { requiresAdmin: true } },
    { path: '/admin/lapangan', component: AdminFields, meta: { requiresAdmin: true } },
    { path: '/admin/jenis-lapangan', component: AdminFieldTypes, meta: { requiresAdmin: true } },
    { path: '/admin/tarif', component: AdminTariffs, meta: { requiresAdmin: true } },
    { path: '/admin/pengguna', component: AdminUsers, meta: { requiresAdmin: true } },
    { path: '/admin/rekap-pendapatan', component: AdminRevenue, meta: { requiresAdmin: true } },
    { path: '/admin/audit-log', component: AdminAuditLog, meta: { requiresAdmin: true } },
    { path: '/petugas', redirect: '/petugas/booking' },
    { path: '/petugas/booking', component: PetugasBookings, meta: { requiresPetugas: true } },
    { path: '/petugas/booking/baru', component: PetugasBookingCreate, meta: { requiresPetugas: true } },
    { path: '/petugas/booking/:id', component: PetugasBookingDetail, meta: { requiresPetugas: true } },
    { path: '/petugas/jadwal', component: PetugasSchedule, meta: { requiresPetugas: true } },
    { path: '/penyewa', redirect: '/penyewa/jadwal' },
    { path: '/penyewa/jadwal', component: PenyewaSchedule, meta: { requiresPenyewa: true } },
    { path: '/penyewa/booking', component: PenyewaBookings, meta: { requiresPenyewa: true } },
    { path: '/penyewa/booking/baru', component: PenyewaBookingCreate, meta: { requiresPenyewa: true } },
    { path: '/penyewa/booking/:id/bukti', component: PenyewaBookingReceipt, meta: { requiresPenyewa: true } },
    { path: '/penyewa/booking/:id', component: PenyewaBookingStatus, meta: { requiresPenyewa: true } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, top: 24, behavior: 'smooth' }
    return { top: 0 }
  },
})

router.beforeEach(async (to) => {
  // Cek peran ke backend supaya perubahan role / token kadaluarsa tidak
  // membuat halaman protected tetap terbuka hanya karena localStorage.
  if (localStorage.getItem('stryna_token')) await verifySession()

  let user: { role?: string } = {}
  try {
    user = JSON.parse(localStorage.getItem('stryna_user') || '{}')
  } catch {
    user = {}
  }

  const role = String(user.role || '').trim().toLowerCase()
  const hasToken = Boolean(localStorage.getItem('stryna_token'))
  if (to.meta.requiresAdmin === true && (!hasToken || role !== 'admin')) return role === 'petugas' ? '/petugas/booking' : '/'
  if (to.meta.requiresPetugas === true && (!hasToken || role !== 'petugas')) return role === 'admin' ? '/admin/dashboard' : '/'
  if (to.meta.requiresPenyewa === true && (!hasToken || role !== 'penyewa')) return role === 'admin' ? '/admin/dashboard' : role === 'petugas' ? '/petugas/booking' : '/'
  if (to.path === '/' && hasToken && role === 'admin') return '/admin/dashboard'
  if (to.path === '/' && hasToken && role === 'petugas') return '/petugas/booking'
  if (to.path === '/' && hasToken && role === 'penyewa') return '/penyewa/jadwal'
})

export default router
