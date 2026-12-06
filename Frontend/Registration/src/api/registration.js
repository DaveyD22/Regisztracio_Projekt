const API_BASE = '/api/registration'

function getToken() {
  return localStorage.getItem('authToken')
}

async function request(path, options = {}) {
  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
        ...options.headers
      }
    })
  } catch {
    throw new Error('Cannot reach the server. Check that the backend is running.')
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    if (response.status === 401 && getToken()) {
      localStorage.removeItem('authToken')
      localStorage.removeItem('authUser')
      window.dispatchEvent(new Event('auth-expired'))
    }
    throw new Error(data.message || data.error || `Request failed (${response.status}).`)
  }
  return data
}

const post = (path, payload) => request(path, {
  method: 'POST',
  body: JSON.stringify(payload)
})

export function login(credentials) {
  return post('/login', credentials)
}

export function register(details) {
  return post('/register', details)
}

export function getClasses(search = '') {
  const query = search ? `?search=${encodeURIComponent(search)}` : ''
  return request(`/${query}`)
}

export function getCurrentUser() {
  return request("/me")
}

export function getMyBookings() {
  return request('/my-bookings')
}

export function applyForClass(lessonId) {
  return post('/book', { lessonId })
}

export function cancelBooking(lessonId) {
  return request(`/book/${lessonId}`, { method: 'DELETE' })
}
export function createClass(details) {
  return post('/create', details)
}

export function deleteClass(lessonId) {
  return request(`/delete-lesson/${lessonId}`, { method: 'DELETE' })
}
