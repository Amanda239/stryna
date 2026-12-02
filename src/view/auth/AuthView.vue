<template>
  <main class="auth-page" :class="{ 'is-register': isRegister }">
    <div class="auth-frame">
      <!-- BRAND PANEL -->
      <aside class="brand-panel">
        <a href="#" class="brand" aria-label="STRYNA beranda" @click.prevent="switchMode('login')">
          <span>STRYNA</span>
        </a>

        <p class="brand-caption">Strong, Youth, Arena</p>

        <div class="photo-wrap">
          <img
            class="court-photo"
            src="https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?auto=format&fit=crop&w=1200&q=85"
            alt="Lapangan olahraga"
          />
        </div>

        <div class="brand-message">
          <h2>
            Lebih banyak main.
            <br />
            Lebih banyak cerita.
          </h2>

          <p>Pesan lapangan favoritmu, ajak teman, dan nikmati setiap pertandingan.</p>
        </div>
      </aside>

      <!-- FORM PANEL -->
      <section class="form-panel">
        <div class="form-content" :class="{ 'register-content': isRegister }">
          <!-- HEADING -->
          <div class="step-label">
            {{ isRegister ? 'MULAI BERGABUNG' : 'SELAMAT DATANG KEMBALI' }}
          </div>

          <h1>
            {{ isRegister ? 'Gabung ke STRYNA.' : 'Siap main lagi?' }}
          </h1>

          <p class="form-subtitle">
            {{
              isRegister
                ? 'Buat akun penyewa dan temukan jadwal terbaikmu.'
                : 'Masuk untuk melanjutkan rencana bermainmu.'
            }}
          </p>

          <!-- FORM -->
          <form @submit.prevent="submitForm">
            <!-- NAMA -->
            <div v-if="isRegister" class="field">
              <label for="register-name"> Nama lengkap </label>

              <input
                id="register-name"
                v-model="registerName"
                type="text"
                autocomplete="name"
                maxlength="100"
                placeholder="Nama user"
                required
              />
            </div>

            <!-- NOMOR HP -->
            <div v-if="isRegister" class="field">
              <label for="register-phone"> Nomor HP </label>

              <input
                id="register-phone"
                v-model="registerPhone"
                type="tel"
                autocomplete="tel"
                inputmode="tel"
                maxlength="20"
                placeholder="08xx xxxx xxxx"
                required
              />
              <small>Pastikan nomor HP aktif.</small>
            </div>

            <!-- EMAIL -->
            <div class="field">
              <label for="email"> Email </label>

              <input
                id="email"
                v-if="isRegister"
                v-model="registerEmail"
                type="email"
                autocomplete="email"
                maxlength="100"
                placeholder="user@email.com"
                required
              />

              <input
                id="email"
                v-else
                v-model="loginEmail"
                type="text"
                inputmode="email"
                autocomplete="username"
                placeholder="user@email.com"
                required
              />
              <small v-if="!isRegister">Username lama juga masih bisa dipakai.</small>
            </div>

            <!-- PASSWORD -->
            <div class="field">
              <label for="password"> Password </label>

              <div class="input-shell">
                <input
                  v-if="isRegister"
                  id="password"
                  v-model="registerPassword"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="new-password"
                  minlength="8"
                  placeholder="Minimal 8 karakter"
                  required
                />

                <input
                  v-else
                  id="password"
                  v-model="loginPassword"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="current-password"
                  placeholder="Masukkan password"
                  required
                />

                <button
                  class="reveal-button"
                  type="button"
                  :aria-label="showPassword ? 'Sembunyikan password' : 'Tampilkan password'"
                  @click="showPassword = !showPassword"
                >
                  <EyeOff v-if="showPassword" :size="16" />
                  <Eye v-else :size="16" />
                </button>
              </div>

              <small v-if="isRegister"> Password akan dipakai untuk login. </small>
              <small v-else> Gunakan akun sesuai peran yang diberikan. </small>
            </div>

            <!-- KONFIRMASI PASSWORD -->
            <div v-if="isRegister" class="field">
              <label for="confirm-password"> Konfirmasi password </label>

              <div class="input-shell">
                <input
                  id="confirm-password"
                  v-model="confirmPassword"
                  :type="showConfirmPassword ? 'text' : 'password'"
                  autocomplete="new-password"
                  minlength="8"
                  placeholder="Ulangi password"
                  required
                />

                <button
                  class="reveal-button"
                  type="button"
                  :aria-label="showConfirmPassword ? 'Sembunyikan konfirmasi password' : 'Tampilkan konfirmasi password'"
                  @click="showConfirmPassword = !showConfirmPassword"
                >
                  <EyeOff v-if="showConfirmPassword" :size="16" />
                  <Eye v-else :size="16" />
                </button>
              </div>

              <ul class="password-rules">
                <li>Minimal 8 karakter.</li>
                <li>Konfirmasi password wajib sama dengan password.</li>
              </ul>
            </div>

            <!-- SUBMIT BUTTON -->
            <button class="submit-button" type="submit" :disabled="busy">
              <span>
                {{ busy ? 'Memproses...' : isRegister ? 'Buat akun penyewa' : 'Masuk ke STRYNA' }}
              </span>

              <ArrowRight v-if="!busy" :size="16" />
            </button>

            <!-- FEEDBACK -->
            <p v-if="message" class="form-message" :class="`is-${feedbackType}`" role="status" aria-live="polite">
              {{ message }}
            </p>
          </form>

          <!-- SWITCH MODE -->
          <p class="switch-prompt">
            {{ isRegister ? 'Sudah punya akun?' : 'Belum punya akun?' }}

            <button type="button" @click="switchMode(isRegister ? 'login' : 'register')">
              {{ isRegister ? 'Masuk' : 'Daftar sekarang' }}
            </button>
          </p>
        </div>

        <!-- FOOTER -->
      </section>
    </div>
  </main>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowRight, Eye, EyeOff } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import { getApiErrorMessage, login, register } from '../services/authApi'

type Mode = 'login' | 'register'

const params = new URLSearchParams(window.location.search)

const mode = ref<Mode>(params.get('mode') === 'register' ? 'register' : 'login')
const router = useRouter()

const isRegister = computed(() => mode.value === 'register')

const showPassword = ref(false)
const showConfirmPassword = ref(false)
const busy = ref(false)

const message = ref('')
const feedbackType = ref<'success' | 'error'>('success')

// Login form
const loginEmail = ref('')
const loginPassword = ref('')

// Register form
const registerName = ref('')
const registerPhone = ref('')
const registerEmail = ref('')
const registerPassword = ref('')
const confirmPassword = ref('')

// Mengubah mode login/register
function switchMode(nextMode: Mode) {
  mode.value = nextMode
  message.value = ''
  feedbackType.value = 'success'
  showPassword.value = false
  showConfirmPassword.value = false

  const url = new URL(window.location.href)

  if (nextMode === 'register') {
    url.searchParams.set('mode', 'register')
  } else {
    url.searchParams.delete('mode')
  }

  window.history.replaceState({}, '', url)
}

// Menampilkan pesan
function showMessage(text: string, type: 'success' | 'error' = 'success') {
  message.value = text
  feedbackType.value = type
}

// Proses register
async function handleRegister() {
  if (registerPassword.value !== confirmPassword.value) {
    showMessage('Konfirmasi password belum sama.', 'error')
    return
  }

  if (registerPassword.value.length < 8) {
    showMessage('Password minimal terdiri dari 8 karakter.', 'error')
    return
  }

  const result = await register({
    nama: registerName.value.trim(),
    email: registerEmail.value.trim(),
    password: registerPassword.value,
    no_hp: registerPhone.value.trim(),
  })

  // Setelah berhasil daftar, kembali ke halaman login
  loginEmail.value = registerEmail.value.trim()
  loginPassword.value = ''

  registerName.value = ''
  registerPhone.value = ''
  registerEmail.value = ''
  registerPassword.value = ''
  confirmPassword.value = ''
  showConfirmPassword.value = false

  switchMode('login')

  showMessage(`${result.message} Silakan masuk dengan akun baru.`, 'success')
}

// Proses login
async function handleLogin() {
  const result = await login(loginEmail.value.trim(), loginPassword.value)

  // Simpan token dan data pengguna
  localStorage.setItem('stryna_token', result.token)
  localStorage.setItem('stryna_user', JSON.stringify(result.user))

  showMessage(`Halo, ${result.user.nama}! Login sebagai ${result.user.role} berhasil.`, 'success')

  const role = String(result.user.role || '')
    .trim()
    .toLowerCase()
  const destination =
    role === 'admin'
      ? '/admin/dashboard'
      : role === 'petugas'
        ? '/petugas/booking'
        : role === 'penyewa'
          ? '/penyewa/jadwal'
          : null

  if (destination) {
    await router.replace(destination)
  } else {
    throw new Error(`Role akun "${result.user.role || 'tidak diketahui'}" belum memiliki halaman tujuan.`)
  }
}

// Submit form
async function submitForm() {
  if (busy.value) return

  message.value = ''
  busy.value = true

  try {
    if (isRegister.value) {
      await handleRegister()
    } else {
      await handleLogin()
    }
  } catch (error) {
    showMessage(getApiErrorMessage(error), 'error')
  } finally {
    busy.value = false
  }
}
</script>
<style src="../../assets/css/auth.css"></style>
