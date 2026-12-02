<template>
  <div class="admin-shell">
    <AdminSidebar />
    <main class="admin-main">
      <header class="admin-topbar">
        <div class="admin-breadcrumb">Admin <span>/</span> Data pengguna</div>
        <div class="admin-profile">
          <strong class="admin-profile-name">{{ adminName }}</strong><span>Admin</span>
        </div>
      </header>
      <div class="admin-content">
        <div class="admin-page-heading">
          <div>
            <h1>Data pengguna</h1>
            <p>Kelola akun penyewa, petugas, dan admin STRYNA.</p>
          </div>
          <div class="admin-heading-actions">
            <button class="admin-month" type="button" @click="load" :disabled="loading">
              <RefreshCw :size="14" /> Muat ulang</button><button class="admin-primary-button" type="button" @click="addUser">
              <UserPlus :size="14" /> Tambah pengguna
            </button>
          </div>
        </div>
        <div v-if="error" class="admin-alert" role="alert">{{ error }}</div>
        <div v-if="notice" class="admin-notice" role="status">{{ notice }}</div>

        <div class="admin-management-grid users-management-grid">
          <section class="admin-panel admin-table-panel">
            <div class="user-filters">
              <label class="admin-search"><Search :size="14" /><input
                  v-model="search"
                  type="search"
                  placeholder="Cari nama atau username…"
                  @input="resetPage"
              /></label>
              <label class="admin-select-label role-filter"
                >Peran<select v-model="selectedRole" @change="resetPage">
                  <option value="semua">Semua peran</option>
                  <option value="penyewa">Penyewa</option>
                  <option value="petugas">Petugas</option>
                  <option value="admin">Admin</option>
                </select></label
              >
            </div>
            <div class="admin-table-wrap">
              <table class="admin-table users-table">
                <thead>
                  <tr>
                    <th>Nama</th>
                    <th>Username</th>
                    <th>Peran</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="user in pageUsers" :key="user.id">
                    <td>
                      <strong>{{ user.nama }}</strong>
                    </td>
                    <td>{{ user.username }}</td>
                    <td>
                      <span class="user-role-badge" :class="`role-${user.role}`">{{ roleLabel(user.role) }}</span>
                    </td>
                    <td>
                      <button
                        class="admin-status status-toggle"
                        :class="user.is_active ? 'is-active' : 'is-inactive'"
                        type="button"
                        :disabled="user.id === currentUserId"
                        @click="toggleStatus(user)"
                      >
                        {{ user.is_active ? 'Aktif' : 'Nonaktif' }}
                      </button>
                    </td>
                    <td>
                      <div class="admin-row-actions">
                        <button v-if="user.id !== currentUserId" type="button" @click="editUser(user)">
                          <Pencil :size="13" /> Edit</button><button v-if="user.id !== currentUserId" type="button" class="is-danger" @click="remove(user)">
                          <Trash2 :size="13" /> Hapus</button><span v-if="user.role === 'admin' && user.id === currentUserId" class="admin-self-label"
                          >Akun Anda</span
                        >
                      </div>
                    </td>
                  </tr>
                  <tr v-if="!loading && pageUsers.length === 0">
                    <td colspan="5" class="admin-table-empty">Tidak ada pengguna yang cocok.</td>
                  </tr>
                  <tr v-if="loading">
                    <td colspan="5" class="admin-table-empty">Memuat data…</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="admin-pagination">
              <span
                >{{ filteredUsers.length ? (page - 1) * pageSize + 1 : 0 }}–{{
                  Math.min(page * pageSize, filteredUsers.length)
                }}
                dari {{ filteredUsers.length }} pengguna</span
              >
              <div>
                <button type="button" :disabled="page <= 1" @click="page--">‹</button><button
                  v-for="number in totalPages"
                  :key="number"
                  type="button"
                  :class="{ 'is-current': page === number }"
                  @click="page = number"
                >
                  {{ number }}</button><button type="button" :disabled="page >= totalPages" @click="page++">›</button>
              </div>
            </div>
            <p class="admin-table-help">Akun yang sedang digunakan tidak dapat diedit, dinonaktifkan, atau dihapus.</p>
          </section>
        </div>
        <AdminModal
          v-if="modalOpen"
          :title="editId ? 'Edit pengguna' : 'Tambah pengguna'"
          :description="editId ? 'Perbarui informasi akun.' : 'Buat akun penyewa, petugas, atau admin.'"
          @close="modalOpen = false"
        >
          <form class="admin-form" @submit.prevent="submit">
            <label
              >Email<input
                v-model="form.email"
                type="email"
                maxlength="100"
                placeholder="nama@email.com"
                autocomplete="email"
                required
            /></label>
            <p class="admin-form-help">
              {{
                editId
                  ? 'Email digunakan untuk login. Username lama tetap berlaku.'
                  : 'Email digunakan untuk login. Username dibuat otomatis dari email.'
              }}
            </p>
            <label
              >Nama lengkap<input v-model="form.nama" type="text" maxlength="100" placeholder="Nama pengguna" required
            /></label>
            <label
              >Nomor HP <span class="optional-label">(opsional)</span><input v-model="form.no_hp" type="tel" maxlength="20" placeholder="08xx xxxx xxxx"
            /></label>
            <label
              >Peran<select v-model="form.role">
                <option value="penyewa">Penyewa</option>
                <option value="petugas">Petugas</option>
                <option value="admin">Admin</option>
              </select></label
            >
            <label
              >{{ editId ? 'Password baru' : 'Password awal' }}
              <span v-if="editId" class="optional-label">(opsional)</span>
              <span class="password-shell">
                <input
                  v-model="form.password"
                  :type="showPassword ? 'text' : 'password'"
                  minlength="8"
                  :placeholder="editId ? 'Kosongkan jika tidak diubah' : 'Minimal 8 karakter'"
                  :required="!editId"
                />
                <button
                  class="password-reveal"
                  type="button"
                  :aria-label="showPassword ? 'Sembunyikan password' : 'Tampilkan password'"
                  @click="showPassword = !showPassword"
                >
                  <EyeOff v-if="showPassword" :size="16" />
                  <Eye v-else :size="16" />
                </button>
              </span>
            </label>
            <p class="admin-form-help">
              {{ editId ? 'Kosongkan password jika tidak ingin mengubahnya.' : 'Password akan dipakai pengguna untuk login.' }}
              <strong>Ketentuan: minimal 8 karakter.</strong>
            </p>
            <div class="modal-actions">
              <button class="admin-secondary-button" type="button" @click="modalOpen = false">Batal</button><button class="admin-primary-button" type="submit" :disabled="saving">
                {{ saving ? 'Menyimpan…' : editId ? 'Simpan perubahan' : 'Simpan pengguna' }}
              </button>
            </div>
          </form>
        </AdminModal>
        <AdminModal
          v-if="pendingDelete"
          title="Hapus pengguna?"
          description="Tindakan ini tidak dapat dibatalkan."
          @close="pendingDelete = null"><p class="admin-confirm-copy">
            Yakin ingin menghapus <strong>{{ pendingDelete.nama }}</strong
            >?
          </p>
          <div class="modal-actions">
            <button class="admin-secondary-button" type="button" @click="pendingDelete = null">Batal</button><button class="admin-primary-button is-danger-button" type="button" @click="confirmDelete">
              Hapus pengguna
            </button>
          </div></AdminModal
        >
      </div>
    </main>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Eye, EyeOff, Pencil, RefreshCw, Search, Trash2, UserPlus } from 'lucide-vue-next'
import AdminSidebar from './AdminSidebar.vue'
import AdminModal from './AdminModal.vue'
import {
  deleteAdminUser,
  getAdminApiError,
  getAdminUsers,
  saveAdminUser,
  updateAdminUserStatus,
  type AdminUser,
} from '../services/adminService'

const users = ref<AdminUser[]>([])
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const notice = ref('')
const modalOpen = ref(false)
const showPassword = ref(false)
const pendingDelete = ref<AdminUser | null>(null)
const search = ref('')
const selectedRole = ref('semua')
const page = ref(1)
const pageSize = 10
const editId = ref<number | null>(null)
const currentUserId = ref<number | null>(null)
const adminName = ref('Admin')
try {
  const currentUser = JSON.parse(localStorage.getItem('stryna_user') || '{}')
  currentUserId.value = Number(currentUser.id) || null
  adminName.value = currentUser.nama || 'Admin'
} catch {
  // Keep a safe fallback if browser storage is unreadable.
}
const form = reactive({
  nama: '',
  username: '',
  email: '',
  no_hp: '',
  role: 'penyewa' as 'penyewa' | 'petugas' | 'admin',
  password: '',
})

const filteredUsers = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  return users.value.filter((user) => {
    const matchesText =
      !keyword || [user.nama, user.username, user.email || ''].some((value) => value.toLowerCase().includes(keyword))
    return matchesText && (selectedRole.value === 'semua' || user.role === selectedRole.value)
  })
})
const totalPages = computed(() => Math.max(1, Math.ceil(filteredUsers.value.length / pageSize)))
const pageUsers = computed(() => filteredUsers.value.slice((page.value - 1) * pageSize, page.value * pageSize))

function resetForm() {
  editId.value = null
  form.nama = ''
  form.username = ''
  form.email = ''
  form.no_hp = ''
  form.role = 'penyewa'
  form.password = ''
  showPassword.value = false
}

function editUser(user: AdminUser) {
  if (user.id === currentUserId.value) return
  editId.value = user.id
  form.nama = user.nama
  form.username = user.username
  form.email = user.email || ''
  form.no_hp = user.no_hp || ''
  form.role = user.role === 'petugas' ? 'petugas' : user.role === 'admin' ? 'admin' : 'penyewa'
  form.password = ''
  showPassword.value = false
  notice.value = ''
  modalOpen.value = true
}
function addUser() {
  resetForm()
  modalOpen.value = true
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    users.value = await getAdminUsers()
    page.value = Math.min(page.value, totalPages.value)
  } catch (cause) {
    error.value = getAdminApiError(cause)
  } finally {
    loading.value = false
  }
}

async function submit() {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    error.value = 'Email wajib diisi dengan format yang benar.'
    return
  }
  if ((!editId.value && !form.password) || (form.password && form.password.length < 8)) {
    error.value = 'Password minimal 8 karakter.'
    return
  }
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    const result = await saveAdminUser(editId.value, {
      nama: form.nama.trim(),
      ...(editId.value ? { username: form.username.trim() } : {}),
      email: form.email.trim().toLowerCase(),
      no_hp: form.no_hp.trim(),
      role: form.role,
      ...(form.password ? { password: form.password } : {}),
    })
    notice.value = result.message
    resetForm()
    modalOpen.value = false
    await load()
  } catch (cause) {
    error.value = getAdminApiError(cause)
  } finally {
    saving.value = false
  }
}

function remove(user: AdminUser) {
  if (user.id === currentUserId.value) {
    error.value = 'Akun admin yang sedang digunakan tidak bisa dihapus.'
    return
  }
  pendingDelete.value = user
}
async function confirmDelete() {
  const user = pendingDelete.value
  if (!user) return
  error.value = ''
  notice.value = ''
  try {
    const result = await deleteAdminUser(user.id)
    notice.value = result.message
    if (editId.value === user.id) resetForm()
    pendingDelete.value = null
    await load()
  } catch (cause) {
    error.value = getAdminApiError(cause)
  }
}

async function toggleStatus(user: AdminUser) {
  if (user.id === currentUserId.value) {
    error.value = 'Status akun yang sedang digunakan tidak bisa diubah.'
    return
  }
  error.value = ''
  notice.value = ''
  try {
    const result = await updateAdminUserStatus(user.id, !user.is_active)
    notice.value = result.message
    await load()
  } catch (cause) {
    error.value = getAdminApiError(cause)
  }
}

function resetPage() {
  page.value = 1
}
function roleLabel(role: string) {
  return role.charAt(0).toUpperCase() + role.slice(1)
}

onMounted(load)
</script>
