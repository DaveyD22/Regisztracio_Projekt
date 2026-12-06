<script setup>
import { computed, onMounted, ref } from 'vue'
import { applyForClass, cancelBooking, createClass, deleteClass, getClasses, getMyBookings } from '../api/registration.js'

const emit = defineEmits(['logout'])
const classes = ref([])
const bookings = ref([])
const search = ref('')
const loading = ref(true)
const busyId = ref(null)
const creatingClass = ref(false)
const deletingId = ref(null)
const classForm = ref({ title: '', description: '', capacity: 12, teacher_name: '', room_name: '', start_time: '', end_time: '' })
const notice = ref({ type: '', text: '' })
const user = ref((() => {
  try { return JSON.parse(localStorage.getItem('authUser') || '{}') } catch { return {} }
})())
const bookedIds = computed(() => new Set(bookings.value.map(item => Number(item.lessonId))))
const isAdmin = computed(() => String(user.value.role || '').trim().toUpperCase() === 'ADMIN')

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

async function submitNewClass() {
  notice.value = { type: '', text: '' }
  creatingClass.value = true
  try {
    const payload = {
      ...classForm.value,
      capacity: Number(classForm.value.capacity),
      start_time: new Date(classForm.value.start_time).toISOString(),
      end_time: new Date(classForm.value.end_time).toISOString()
    }
    const result = await createClass(payload)
    notice.value = { type: 'success', text: result.message || 'Class created successfully.' }
    classForm.value = { title: '', description: '', capacity: 12, teacher_name: '', room_name: '', start_time: '', end_time: '' }
    await loadData()
  } catch (error) {
    notice.value = { type: 'error', text: error.message }
  } finally {
    creatingClass.value = false
  }
}

async function removeClass(lesson) {
  const confirmed = window.confirm(`Delete “${lesson.title}”? This will also remove all applications for this class.`)
  if (!confirmed) return
  deletingId.value = lesson.id
  notice.value = { type: '', text: '' }
  try {
    const result = await deleteClass(lesson.id)
    notice.value = { type: 'success', text: result.message || 'Class deleted successfully.' }
    await loadData()
  } catch (error) {
    notice.value = { type: 'error', text: error.message }
  } finally {
    deletingId.value = null
  }
}

onMounted(loadData)
</script>

<template>
  <main class="min-h-screen bg-[#f7f8f5] text-[#17221e]">
    <header class="border-b border-[#e5e9e3] bg-white">
      <div class="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <a href="https://mathiasz.hu/" class="inline-flex items-center gap-2.5 font-[Manrope] text-[22px] font-extrabold tracking-tight text-[#17221e] no-underline">
          <span class="grid h-8 w-8 place-items-center rounded-[10px] bg-[#009ee7] text-lg text-[#e7fff7]">✳</span>
          Mathiász<span class="-ml-2.5 text-[#78966b]">.</span>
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
        <h1 class="mt-2 font-[Manrope] text-3xl font-bold tracking-tight sm:text-4xl">Choose which classes you want to attend.</h1>
        <p class="mt-2 text-sm text-[#77817a]">Browse available classes and manage your applications.</p>
      </div>

      <div v-if="notice.text" role="status" class="mb-6 rounded-xl px-4 py-3 text-sm"
        :class="notice.type === 'success' ? 'bg-[#edf5e9] text-[#365f35]' : 'bg-[#fff0ee] text-[#a33e32]'">
        {{ notice.text }}
      </div>

      <section v-if="isAdmin" class="mb-8 rounded-2xl border border-[#dce7d7] bg-[#f0f5ed] p-5 sm:p-7">
        <div class="mb-5 flex items-center justify-between gap-3">
          <div>
            <p class="text-[10px] font-bold tracking-[1.7px] text-[#647f5d]">ADMIN TOOLS</p>
            <h2 class="mt-1 text-xl font-bold">Create a new class</h2>
            <p class="mt-1 text-xs text-[#718071]">Only administrators can publish or delete classes.</p>
          </div>
          <span class="rounded-full bg-white px-3 py-1.5 text-[10px] font-bold tracking-wide text-[#56734e]">ADMIN</span>
        </div>
        <form class="grid gap-3 sm:grid-cols-2" @submit.prevent="submitNewClass">
          <label class="flex flex-col gap-1.5 text-xs font-semibold text-[#405044]">Class title
            <input v-model="classForm.title" required maxlength="255" placeholder="e.g. Beginner pottery" class="rounded-lg border border-[#d9e2d5] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#77936f]" />
          </label>
          <label class="flex flex-col gap-1.5 text-xs font-semibold text-[#405044]">Teacher name
            <input v-model="classForm.teacher_name" required maxlength="255" placeholder="Teacher name" class="rounded-lg border border-[#d9e2d5] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#77936f]" />
          </label>
          <label class="flex flex-col gap-1.5 text-xs font-semibold text-[#405044]">Room
            <input v-model="classForm.room_name" required maxlength="255" placeholder="Room or studio" class="rounded-lg border border-[#d9e2d5] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#77936f]" />
          </label>
          <label class="flex flex-col gap-1.5 text-xs font-semibold text-[#405044]">Capacity
            <input v-model.number="classForm.capacity" type="number" min="1" step="1" required class="rounded-lg border border-[#d9e2d5] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#77936f]" />
          </label>
          <label class="flex flex-col gap-1.5 text-xs font-semibold text-[#405044] sm:col-span-2">Description
            <textarea v-model="classForm.description" required maxlength="255" rows="2" placeholder="What will students learn?" class="rounded-lg border border-[#d9e2d5] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#77936f]"></textarea>
          </label>
          <label class="flex flex-col gap-1.5 text-xs font-semibold text-[#405044]">Starts
            <input v-model="classForm.start_time" type="datetime-local" required class="rounded-lg border border-[#d9e2d5] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#77936f]" />
          </label>
          <label class="flex flex-col gap-1.5 text-xs font-semibold text-[#405044]">Ends
            <input v-model="classForm.end_time" type="datetime-local" required :min="classForm.start_time" class="rounded-lg border border-[#d9e2d5] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#77936f]" />
          </label>
          <div class="sm:col-span-2 sm:flex sm:justify-end">
            <button type="submit" :disabled="creatingClass" class="w-full rounded-lg bg-[#1d392d] px-5 py-3 text-xs font-bold text-white hover:bg-[#294b3a] disabled:opacity-50 sm:w-auto">
              {{ creatingClass ? 'Creating class...' : '＋ Create class' }}
            </button>
          </div>
        </form>
      </section>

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
            <template v-if="isAdmin">
              <button @click="removeClass(lesson)" :disabled="deletingId === lesson.id"
                class="rounded-lg border border-[#f0c9c4] bg-[#fff8f7] px-4 py-3 text-xs font-bold text-[#a33e32] hover:bg-[#fff0ee] disabled:opacity-50">
                {{ deletingId === lesson.id ? 'Deleting...' : 'Delete class' }}
              </button>
            </template>
            <template v-else>
              <button v-if="bookedIds.has(Number(lesson.id))" @click="cancel(lesson.id)" :disabled="busyId === lesson.id"
                class="rounded-lg border border-[#dfe4de] px-4 py-3 text-xs font-bold text-[#536257] hover:bg-[#f7f8f5] disabled:opacity-50">
                {{ busyId === lesson.id ? 'Please wait...' : 'Cancel application' }}
              </button>
              <button v-else @click="apply(lesson)" :disabled="busyId === lesson.id"
                class="rounded-lg bg-[#1d392d] px-4 py-3 text-xs font-bold text-white hover:bg-[#294b3a] disabled:opacity-50">
                {{ busyId === lesson.id ? 'Applying...' : 'Apply for class' }}
              </button>
            </template>
          </article>
        </div>
      </div>

      <section class="rounded-2xl border border-[#e4e9e2] bg-white p-5 sm:p-7">
        <div class="mb-5">
          <p class="text-[10px] font-bold tracking-[1.7px] text-[#82917f]">YOUR ACTIVITY</p>
          <h2 class="mt-1 text-xl font-bold">My classes</h2>
        </div>
        <div v-if="bookings.length === 0" class="rounded-xl bg-[#f7f8f5] px-5 py-8 text-center text-sm text-[#849087]">No class applications to show yet.</div>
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
