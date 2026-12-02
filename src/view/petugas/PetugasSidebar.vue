<template>
  <button class="admin-menu-toggle" type="button" aria-label="Buka menu" @click="mobileOpen = true">
    <Menu :size="20" />
  </button>
  <div v-if="mobileOpen" class="admin-sidebar-scrim" @click="mobileOpen = false"></div>
  <aside class="admin-sidebar" :class="{ 'is-open': mobileOpen }">
    <div class="admin-sidebar-top">
      <RouterLink class="admin-brand" to="/petugas/booking" @click="mobileOpen = false">STRYNA</RouterLink><button class="admin-menu-close" type="button" aria-label="Tutup menu" @click="mobileOpen = false">
        <X :size="18" />
      </button>
      <p class="admin-brand-caption">Strong, Youth, Arena</p>
    </div>
    <p class="admin-nav-label">MENU UTAMA</p>
    <nav class="admin-nav" aria-label="Navigasi petugas">
      <RouterLink
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        class="admin-nav-link"
        :class="{ 'is-active': isActive(link.to) }"
        @click="mobileOpen = false"><component :is="link.icon" :size="16" stroke-width="1.8" /><span>{{ link.label }}</span></RouterLink
      >
    </nav>
    <div class="admin-sidebar-bottom">
      <button class="admin-logout" type="button" @click="logoutPrompt = true"><LogOut :size="15" /> Keluar</button>
    </div>
  </aside>
  <AdminModal
    v-if="logoutPrompt"
    title="Keluar dari akun?"
    description="Kamu perlu login lagi untuk membuka workspace petugas."
    @close="logoutPrompt = false"><div class="logout-modal-actions">
      <button class="admin-secondary-button" type="button" :disabled="loggingOut" @click="logoutPrompt = false">
        Tetap di sini</button><button class="admin-primary-button" type="button" :disabled="loggingOut" @click="logout">
        {{ loggingOut ? 'Keluar…' : 'Ya, keluar' }}
      </button>
    </div></AdminModal
  >
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { CalendarDays, ClipboardList, LogOut, Menu, Plus, X } from 'lucide-vue-next'
import { logoutPetugas } from '../services/petugasService'
import AdminModal from '../admin/AdminModal.vue'
const route = useRoute(),
  router = useRouter(),
  mobileOpen = ref(false)
const logoutPrompt = ref(false),
  loggingOut = ref(false)
const links = [
  { label: 'Daftar booking', to: '/petugas/booking', icon: ClipboardList },
  { label: 'Jadwal lapangan', to: '/petugas/jadwal', icon: CalendarDays },
  { label: 'Buat booking', to: '/petugas/booking/baru', icon: Plus },
]
function isActive(to: string) {
  return route.path === to || (to === '/petugas/booking' && /^\/petugas\/booking\/\d+$/.test(route.path))
}
async function logout() {
  if (loggingOut.value) return
  loggingOut.value = true
  try {
    await logoutPetugas()
  } catch {
    localStorage.removeItem('stryna_token')
    localStorage.removeItem('stryna_user')
  }
  logoutPrompt.value = false
  await router.replace('/')
  loggingOut.value = false
}
</script>
<style src="../../assets/css/petugas.css"></style>
