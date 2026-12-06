<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { login, register, getMyBookings } from '../api/registration.js'
import ClassDashboard from './ClassDashboard.vue'

const mode = ref('login')
const isAuthenticated = ref(false)

function logout() {
  localStorage.removeItem('authToken')
  localStorage.removeItem('authUser')
  isAuthenticated.value = false
  mode.value = 'login'
  notice.value = { type: 'success', text: 'You have been logged out.' }
}

function handleAuthExpired() {
  isAuthenticated.value = false
  notice.value = { type: 'error', text: 'Your session expired. Please sign in again.' }
}

onMounted(async () => {
  window.addEventListener('auth-expired', handleAuthExpired)
  if (localStorage.getItem('authToken')) {
    try {
      await getMyBookings()
      isAuthenticated.value = true
    } catch {
      localStorage.removeItem('authToken')
      localStorage.removeItem('authUser')
    }
  }
})
onUnmounted(() => window.removeEventListener('auth-expired', handleAuthExpired))
const isRegister = computed(() => mode.value === 'register')
const showPassword = ref(false)
const loading = ref(false)
const notice = ref({ type: '', text: '' })
const form = reactive({
  name: '',
  email: '',
  password: '',
  confirmPassword: ''
})

function switchMode(nextMode) {
  mode.value = nextMode
  notice.value = { type: '', text: '' }
}

async function submitForm() {
  notice.value = { type: '', text: '' }

  if (isRegister.value && form.password !== form.confirmPassword) {
    notice.value = { type: 'error', text: 'The passwords do not match.' }
    return
  }

  if (form.password.length < 6) {
    notice.value = { type: 'error', text: 'Password must contain at least 6 characters.' }
    return
  }

  loading.value = true
  try {
    if (isRegister.value) {
      const result = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password
      })
      if (result.token) {
        localStorage.setItem('authToken', result.token)
        if (result.user) localStorage.setItem('authUser', JSON.stringify(result.user))
        isAuthenticated.value = true
      } else {
        notice.value = { type: 'success', text: result.message || 'Account created. Please sign in.' }
        form.password = ''
        form.confirmPassword = ''
        mode.value = 'login'
      }
    } else {
      const result = await login({
        email: form.email.trim(),
        password: form.password
      })
      if (result.token) localStorage.setItem('authToken', result.token)
      if (result.user) localStorage.setItem('authUser', JSON.stringify(result.user))
      if (!result.token) throw new Error('The server did not return an authentication token.')
      isAuthenticated.value = true
      notice.value = { type: 'success', text: result.message || 'You have signed in successfully.' }
    }
  } catch (error) {
    notice.value = {
      type: 'error',
      text: error instanceof Error ? error.message : 'Something went wrong.'
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <ClassDashboard v-if="isAuthenticated" @logout="logout" />
  <main v-else class="min-h-screen bg-[#f7f8f5] text-[#17221e] lg:grid lg:grid-cols-2">
    <!-- Decorative brand panel -->
    <section class="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#12241f] px-[7.2%] py-10 text-[#f5f4ed] lg:flex">
      <div class="pointer-events-none absolute -right-80 top-[17%] h-[700px] w-[700px] rounded-full border border-white/10 shadow-[0_0_0_70px_rgba(220,232,215,0.025),0_0_0_140px_rgba(220,232,215,0.02)]"></div>
      <a href="https://mathiasz.hu/" class="relative z-10 inline-flex w-fit items-center gap-2.5 font-[Manrope] text-[23px] font-extrabold tracking-[-1.2px] text-white no-underline">
        <span class="grid h-[31px] w-[31px] place-items-center rounded-[10px] bg-[#009ee7] text-lg text-[#f0fffa]">✳</span>
        Mathiász<span class="-ml-2.5 text-[#b4cf9f]">.</span>
      </a>

      <div class="relative z-10 -mt-8 max-w-xl">
        <div class="flex items-center gap-2.5 text-[10px] font-bold tracking-[2px] text-[#c4d6b7]">
          <span class="h-[7px] w-[7px] rounded-full bg-[#b8d29f] shadow-[0_0_0_5px_rgba(184,210,159,0.13)]"></span>
          register for the upcoming open days
        </div>
        <h1 class="mt-7 mb-6 font-[Manrope] text-[clamp(54px,6.2vw,86px)] font-semibold leading-[1.04] tracking-[-2.8px]">
          apply before<br />the <em class="not-italic text-[#b9d1a5]">open space run out.</em>
        </h1>
      </div>

      <div class="pointer-events-none absolute bottom-[18%] right-[4%] h-[270px] w-[270px] rounded-full border border-[#c6dab8]/15 bg-[radial-gradient(circle_at_35%_30%,rgba(195,218,168,0.17),transparent_68%)]"></div>
      <div class="pointer-events-none absolute bottom-[28%] right-[18%] h-[100px] w-[100px] rounded-full border border-[#c6dab8]/15"></div>
    </section>

    <!-- Authentication panel -->
    <section class="flex min-h-screen flex-col items-center justify-center px-6 py-8 sm:px-10 lg:px-[9%]">
      <a href="#" class="mb-12 inline-flex w-full items-center gap-2.5 font-[Manrope] text-[23px] font-extrabold tracking-[-1.2px] text-[#17221e] no-underline lg:hidden">
        <span class="grid h-[31px] w-[31px] place-items-center rounded-[10px] bg-[#d6e5c9] text-lg text-[#18342b]">✳</span>
        studio<span class="-ml-2.5 text-[#b4cf9f]">.</span>
      </a>

      <div class="my-auto w-full max-w-[430px]">
        <header>
          <div class="text-[10px] font-bold tracking-[2px] text-[#72866e]">{{ isRegister ? 'GET STARTED' : 'WELCOME BACK' }}</div>
          <h2 class="mt-3.5 mb-2 font-[Manrope] text-[30px] font-bold leading-tight tracking-[-1.5px] text-[#17221e] sm:text-[34px]">
            {{ isRegister ? 'Create your account' : 'Sign in to your account' }}
          </h2>
          <p class="text-sm leading-relaxed text-[#7a827d]">
            {{ isRegister ? 'A few details and you’re ready to go.' : 'Enter your details to pick up where you left off.' }}
          </p>
        </header>

        <div class="mt-8 mb-6 grid grid-cols-2 rounded-[10px] bg-[#ecefea] p-1">
          <button type="button" @click="switchMode('login')" :aria-pressed="!isRegister"
            :class="['rounded-[7px] px-2 py-3 text-[13px] font-semibold transition', !isRegister ? 'bg-white text-[#20352b] shadow-sm' : 'text-[#7c857f']">
            Sign in
          </button>
          <button type="button" @click="switchMode('register')" :aria-pressed="isRegister"
            :class="['rounded-[7px] px-2 py-3 text-[13px] font-semibold transition', isRegister ? 'bg-white text-[#20352b] shadow-sm' : 'text-[#7c857f']">
            Create account
          </button>
        </div>

        <form class="flex flex-col gap-[17px]" @submit.prevent="submitForm">
          <label v-if="isRegister" class="flex flex-col gap-2 text-xs font-bold text-[#35433b]">
            <span>Full name</span>
            <div class="flex h-[49px] items-center gap-3 rounded-lg border border-[#dfe4de] bg-white px-3.5 text-[#89968d] transition focus-within:border-[#77936f] focus-within:ring-4 focus-within:ring-[#77936f]/10">
              <svg class="h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>
              <input v-model="form.name" name="name" autocomplete="name" placeholder="Your name" maxlength="255" required class="min-w-0 flex-1 bg-transparent text-[13px] text-[#25332b] outline-none placeholder:text-[#aab2ac]" />
            </div>
          </label>

          <label class="flex flex-col gap-2 text-xs font-bold text-[#35433b]">
            <span>Email address</span>
            <div class="flex h-[49px] items-center gap-3 rounded-lg border border-[#dfe4de] bg-white px-3.5 text-[#89968d] transition focus-within:border-[#77936f] focus-within:ring-4 focus-within:ring-[#77936f]/10">
              <svg class="h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
              <input v-model="form.email" name="email" type="email" autocomplete="email" placeholder="you@example.com" required class="min-w-0 flex-1 bg-transparent text-[13px] text-[#25332b] outline-none placeholder:text-[#aab2ac]" />
            </div>
          </label>

          <label class="flex flex-col gap-2 text-xs font-bold text-[#35433b]">
            <span>Password</span>
            <div class="flex h-[49px] items-center gap-3 rounded-lg border border-[#dfe4de] bg-white px-3.5 text-[#89968d] transition focus-within:border-[#77936f] focus-within:ring-4 focus-within:ring-[#77936f]/10">
              <svg class="h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></svg>
              <input v-model="form.password" name="password" :type="showPassword ? 'text' : 'password'" :autocomplete="isRegister ? 'new-password' : 'current-password'" placeholder="At least 6 characters" minlength="6" required class="min-w-0 flex-1 bg-transparent text-[13px] text-[#25332b] outline-none placeholder:text-[#aab2ac]" />
              <button type="button" class="text-[11px] font-bold text-[#718077] hover:text-[#294c39]" @click="showPassword = !showPassword">{{ showPassword ? 'Hide' : 'Show' }}</button>
            </div>
          </label>

          <label v-if="isRegister" class="flex flex-col gap-2 text-xs font-bold text-[#35433b]">
            <span>Confirm password</span>
            <div class="flex h-[49px] items-center gap-3 rounded-lg border border-[#dfe4de] bg-white px-3.5 text-[#89968d] transition focus-within:border-[#77936f] focus-within:ring-4 focus-within:ring-[#77936f]/10">
              <svg class="h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></svg>
              <input v-model="form.confirmPassword" name="confirmPassword" :type="showPassword ? 'text' : 'password'" autocomplete="new-password" placeholder="Enter your password again" required class="min-w-0 flex-1 bg-transparent text-[13px] text-[#25332b] outline-none placeholder:text-[#aab2ac]" />
            </div>
          </label>

          <div v-if="notice.text" role="status" aria-live="polite"
            :class="['flex items-start gap-2 rounded-lg px-3 py-2.5 text-xs leading-relaxed', notice.type === 'success' ? 'bg-[#edf5e9] text-[#365f35]' : 'bg-[#fff0ee] text-[#a33e32]']">
            <span class="font-extrabold">{{ notice.type === 'success' ? '✓' : '!' }}</span>
            <span>{{ notice.text }}</span>
          </div>

          <button type="submit" :disabled="loading"
            class="mt-1 flex h-[51px] items-center justify-center gap-3 rounded-lg bg-[#1d392d] px-5 text-[13px] font-bold text-white transition hover:-translate-y-px hover:bg-[#294b3a] disabled:cursor-wait disabled:opacity-60">
            <span>{{ loading ? 'Please wait...' : (isRegister ? 'Create account' : 'Sign in') }}</span>
            <span aria-hidden="true">→</span>
          </button>
        </form>

        <p class="mt-6 text-center text-xs text-[#7b847e]">
          {{ isRegister ? 'Already have an account?' : 'dont have an account?' }}
          <button type="button" class="ml-1 font-bold text-[#294c39] hover:underline" @click="switchMode(isRegister ? 'login' : 'register')">
            {{ isRegister ? 'Sign in' : 'Create an account' }}
          </button>
        </p>

        <div class="mt-8 flex items-center justify-center gap-1.5 text-[10px] text-[#9aa39c]">
          <span aria-hidden="true">⌑</span>
          Your details are securely transmitted to the server.
        </div>
      </div>

      <footer class="mt-8 text-center text-[10px] text-[#a2aaa4]">© 2026 Mathiász. we await you with open arms.</footer>
    </section>
  </main>
</template>
