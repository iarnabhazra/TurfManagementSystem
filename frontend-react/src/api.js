import axios from 'axios'

// Vite exposes env variables via import.meta.env
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api'

const instance = axios.create({ baseURL: API_BASE, withCredentials: false })

// request interceptor to add token
instance.interceptors.request.use((config) => {
  const token = localStorage.getItem('tms_token')
  if (token) config.headers.Authorization = `Bearer ${token}`

  // Dev-time debug: log when requests are sent and whether a token exists
  try {
    if (import.meta.env.MODE !== 'production') {
      console.debug('[api] request', config.method?.toUpperCase(), config.url, 'token?', !!token)
    }
  } catch(e) {}
  return config
})

// response interceptor to surface 403s to the UI via an event
instance.interceptors.response.use(
  res => res,
  err => {
    if (err?.response?.status === 403){
      const msg = err.response.data?.message || 'Not authorized to perform this action.'
      try { window.dispatchEvent(new CustomEvent('tms:forbidden', { detail: { message: msg } })) } catch(e){}
    }
    return Promise.reject(err)
  }
)

export default {
  // Auth
  register: (payload) => instance.post('/auth/register', payload),
  registerOwner: (payload) => instance.post('/auth/register-owner', payload),
  registerAdmin: (payload) => instance.post('/auth/register-admin', payload),
  login: (payload) => instance.post('/auth/login', payload),

  // Turfs
  listTurfs: (params) => instance.get('/turfs', { params }),
  getTurf: (id) => instance.get(`/turfs/${id}`),
  // equipment
  getEquipmentByTurf: (turfId) => instance.get(`/turfs/${turfId}/equipment`),
  // booking equipment details
  getBookingEquipment: (bookingId) => instance.get(`/bookings/${bookingId}/equipment`),

  // payments
  pay: (payload) => instance.post('/payments', payload),

  // bookings
  createBooking: (payload) => instance.post('/bookings', payload),
  getBooking: (id) => instance.get(`/bookings/${id}`),
  getBookings: (userId) => instance.get('/bookings', { params: { userId } }),
  cancelBooking: (id) => instance.post(`/bookings/${id}/cancel`),

  // owner endpoints
  owner: {
    listTurfs: () => instance.get('/owner/turfs'),
    listBookings: (params) => instance.get('/owner/bookings', { params }),
    createTurf: (payload) => instance.post('/owner/turf', payload),
    updateTurf: (id, payload) => instance.put(`/owner/turf/${id}`, payload),
    deleteTurf: (id) => instance.delete(`/owner/turf/${id}`),
    addEquipment: (payload) => instance.post('/owner/equipment', payload),
    updateEquipment: (id, payload) => instance.put(`/owner/equipment/${id}`, payload),
    deleteEquipment: (id) => instance.delete(`/owner/equipment/${id}`),
    listEquipment: (turfId) => instance.get('/owner/equipment', { params: { turfId } }),
  },

  // admin KPIs (placeholders)
  getKpis: () => instance.get('/admin/kpis')
  ,
  admin: {
    recordManualPayment: (payload) => instance.post('/admin/payments/manual', payload),
    getBookingsForDate: (date) => instance.get('/admin/bookings', { params: { date } }),
    reportUtilization: (date) => instance.get('/admin/reports/utilization', { params: { date } }),
    reportRevenue: (params) => instance.get('/admin/reports/revenue', { params }),
    // new aggregated endpoints
    reportUtilizationAgg: (params) => instance.get('/admin/reports/utilization-agg', { params }),
    reportRevenueAgg: (params) => instance.get('/admin/reports/revenue-agg', { params }),
    bootstrapAdmin: (payload) => instance.post('/auth/bootstrap-admin', payload),
    updateTurf: (id, payload) => instance.put(`/admin/turf/${id}`, payload)
  }
}

// check whether the bootstrap endpoint exists (dev-only). Returns a promise<boolean>
export const bootstrapAvailable = () => {
  // use OPTIONS to probe existence without creating a resource
  return instance.options('/auth/bootstrap-admin')
    .then(() => true)
    .catch(err => {
      // If 404 or network error, treat as unavailable
      return false
    })
}

// check whether an admin user already exists (dev-only helper)
export const adminExists = () => {
  return instance.get('/auth/admin-exists')
    .then(r => r.data?.exists === true)
    .catch(() => false)
}
