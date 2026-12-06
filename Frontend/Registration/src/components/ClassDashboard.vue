<script setup>
import { computed, onMounted, ref } from 'vue'
import { applyForClass, cancelBooking, getClasses, getMyBookings } from '../api/registration.js'

const emit = defineEmits(['logout'])
const classes = ref([])
const bookings = ref([])
const search = ref('')
const loading = ref(true)
const busyId = ref(null)
const notice = ref({ type: '', text: '' })
const user = (() => {
  try { return JSON.parse(localStorage.getItem('authUser') || '{}') } catch { return {} }
})()
const bookedIds = computed(() => new Set(bookings.value.map(item => Number(item.lessonId))))

function dateTime(value) {
  if (!value) return 'Time not specified'
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium', timeStyle: 'short'
  })
}

async function loadData() {
  loading.value = true
  try {
    const [classData, bookingData] = await Promise.all([getClasses(search.value), getMyBookings()])
    classes.value = Array.isArray(classData) ? classData : []
    bookings.value = Array.isArray(bookingData) ? bookingData : []
  } catch (error) {
    notice.value = { type: 'error', text: error.message }
  } finally {
    loading.value = false
  }
}

async function apply(lesson) {
  busyId.value = lesson.id
  notice.value = { type: '', text: '' }
  try {
    const result = await applyForClass(lesson.id)
    notice.value = { type: 'success', text: result.message || 'You have applied for this class.' }
    await loadData()
  } catch (error) {
    notice.value = { type: 'error', text: error.message }
  } finally {
    busyId.value = null
  }
}

async function cancel(lessonId) {
  busyId.value = lessonId
  try {
    const result = await cancelBooking(lessonId)
    notice.value = { type: 'success', text: result.message || 'Your application was cancelled.' }
    await loadData()
  } catch (error) {
    notice.value = { type: 'error', text: error.message }
  } finally {
    busyId.value = null
  }
}

async function searchClasses() {
  try {
    const result = await getClasses(search.value)
    classes.value = Array.isArray(result) ? result : []
  } catch (error) {
    notice.value = { type: 'error', text: error.message }
  }
}

onMounted(loadData)
</script>

<template>
  <main class="min-h-screen bg-[#f7f8f5] text-[#17221e]">
    <header class="border-b border-[#e5e9e3] bg-white">
      <div class="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <a href="#" class="inline-flex items-center gap-2.5 font-[Manrope] text-[22px] font-extrabold tracking-tight text-[#17221e] no-underline">
          <span class="grid h-8 w-8 place-items-center rounded-[10px] bg-[#d6e5c9] text-lg text-[#18342b]">✳</span>
          studio<span class="-ml-2.5 text-[#78966b]">.</span>
        </a>
        <div class="flex items-center gap-4">
          <span class="hidden text-sm text-[#68756d] sm:inline">Hello, {{ user.name || user.email || 'Student' }}</span>
          <button @click="emit('logout')" class="rounded-lg border border-[#dce3db] px-4 py-2 text-xs font-bold text-[#34483b] hover:bg-[#f4f7f2]">Log out</button>
        </div>
      </div>
    </header>

    <section class="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      <div class="mb-9">
        <p class="text-[10px] font-bold tracking-[2px] text-[#72866e]">YOUR LEARNING SPACE</p>
        <h1 class="mt-2 font-[Manrope] text-3xl font-bold tracking-tight sm:text-4xl">Discover your next class.</h1>
        <p class="mt-2 text-sm text-[#77817a]">Browse available classes and manage your applications.</p>
      </div>

      <div v-if="notice.text" role="status" class="mb-6 rounded-xl px-4 py-3 text-sm"
        :class="notice.type === 'success' ? 'bg-[#edf5e9] text-[#365f35]' : 'bg-[#fff0ee] text-[#a33e32]'">
        {{ notice.text }}
      </div>

      <div class="mb-10 rounded-2xl border border-[#e4e9e2] bg-white p-5 sm:p-7">
        <div class="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p class="text-[10px] font-bold tracking-[1.7px] text-[#82917f]">CLASS CATALOGUE</p>
            <h2 class="mt-1 text-xl font-bold">Available classes</h2>
          </div>
          <form class="flex w-full gap-2 sm:w-auto" @submit.prevent="searchClasses">
            <input v-model="search" placeholder="Search classes..." class="min-w-0 flex-1 rounded-lg border border-[#dfe4de] px-3 py-2.5 text-sm outline-none focus:border-[#77936f] sm:w-64" />
            <button class="rounded-lg bg-[#1d392d] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#294b3a]">Search</button>
          </form>
        </div>

        <div v-if="loading" class="py-12 text-center text-sm text-[#849087]">Loading classes...</div>
        <div v-else-if="classes.length === 0" class="rounded-xl bg-[#f7f8f5] px-5 py-10 text-center text-sm text-[#849087]">No classes found.</div>
        <div v-else class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <article v-for="lesson in classes" :key="lesson.id" class="flex flex-col rounded-xl border border-[#e8ece6] p-5">
            <div class="mb-3 flex items-start justify-between gap-3">
              <h3 class="text-base font-bold">{{ lesson.title }}</h3>
              <span class="shrink-0 rounded-full bg-[#edf4e9] px-2.5 py-1 text-[10px] font-bold text-[#56734e]">{{ lesson.capacity }} seats</span>
            </div>
            <p class="mb-4 flex-1 text-sm leading-relaxed text-[#78827b]">{{ lesson.description }}</p>
            <dl class="mb-5 space-y-2 text-xs text-[#647168]">
              <div class="flex justify-between gap-3"><dt>Teacher</dt><dd class="font-semibold text-[#35433b]">{{ lesson.Teacher_name || lesson.teacherName || 'Not specified' }}</dd></div>
              <div class="flex justify-between gap-3"><dt>Room</dt><dd class="font-semibold text-[#35433b]">{{ lesson.Room_name || lesson.roomName || 'Not specified' }}</dd></div>
              <div class="flex justify-between gap-3"><dt>Starts</dt><dd class="text-right font-semibold text-[#35433b]">{{ dateTime(lesson.startTime || lesson.start_time) }}</dd></div>
              <div class="flex justify-between gap-3"><dt>Ends</dt><dd class="text-right font-semibold text-[#35433b]">{{ dateTime(lesson.endTime || lesson.end_time) }}</dd></div>
            </dl>
            <button v-if="bookedIds.has(Number(lesson.id))" @click="cancel(lesson.id)" :disabled="busyId === lesson.id"
              class="rounded-lg border border-[#dfe4de] px-4 py-3 text-xs font-bold text-[#536257] hover:bg-[#f7f8f5] disabled:opacity-50">
              {{ busyId === lesson.id ? 'Please wait...' : 'Cancel application' }}
            </button>
            <button v-else @click="apply(lesson)" :disabled="busyId === lesson.id"
              class="rounded-lg bg-[#1d392d] px-4 py-3 text-xs font-bold text-white hover:bg-[#294b3a] disabled:opacity-50">
              {{ busyId === lesson.id ? 'Applying...' : 'Apply for class' }}
            </button>
          </article>
        </div>
      </div>

      <section class="rounded-2xl border border-[#e4e9e2] bg-white p-5 sm:p-7">
        <div class="mb-5">
          <p class="text-[10px] font-bold tracking-[1.7px] text-[#82917f]">YOUR ACTIVITY</p>
          <h2 class="mt-1 text-xl font-bold">My classes</h2>
        </div>
        <div v-if="bookings.length === 0" class="rounded-xl bg-[#f7f8f5] px-5 py-8 text-center text-sm text-[#849087]">You haven't applied for any classes yet.</div>
        <div v-else class="divide-y divide-[#edf0eb]">
          <div v-for="booking in bookings" :key="booking.bookingId" class="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
            <div>
              <h3 class="text-sm font-bold">{{ booking.title }}</h3>
              <p class="mt-1 text-xs text-[#7b867e]">{{ booking.teacherName }} · {{ booking.roomName }} · {{ dateTime(booking.startTime) }}</p>
            </div>
            <span class="rounded-full bg-[#edf4e9] px-3 py-1.5 text-[10px] font-bold text-[#56734e]">{{ booking.status || 'CONFIRMED' }}</span>
          </div>
        </div>
      </section>
    </section>
  </main>
</template>
