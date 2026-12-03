import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 60000,
})

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.error ||
      error.response?.data?.detail ||
      error.message ||
      'Something went wrong. Please try again.'
    return Promise.reject(new Error(typeof message === 'string' ? message : 'Invalid request'))
  },
)

export const endpoints = {
  realDashboard: '/real/dashboard',
  realDataset: '/real/dataset',
  realAnalysis: '/real/analysis',
  realForecasts: '/real/forecasts',
  realForecast: '/real/forecast',
}

export default api
