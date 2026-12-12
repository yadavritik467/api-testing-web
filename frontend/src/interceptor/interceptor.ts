import axios from 'axios'
import { apiBaseUrl } from '../environments/environments'

const AUTH_ROUTES = ['/srop-login', '/srop-signup']
const BACKEND_ORIGIN = apiBaseUrl.replace(/\/+$/, '')

const isOwnApi = (url: string) => {
  if (url.startsWith('/api/v1')) return true
  if (BACKEND_ORIGIN && url.startsWith(`${BACKEND_ORIGIN}/api/v1`)) return true
  return url.startsWith(`${window.location.origin}/api/v1`)
}

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = String(error?.config?.url ?? '')
    const isAuthRoute = AUTH_ROUTES.some((path) => url.includes(path))
    const status = error?.response?.status
    const message = String(error?.response?.data?.message ?? '')
    const isSessionError =
      isOwnApi(url) &&
      !isAuthRoute &&
      (status === 401 ||
        status === 419 ||
        (status === 403 && /token/i.test(message)))

    if (isSessionError) {
      window.dispatchEvent(new Event('auth:expired'))
    }

    return Promise.reject(error)
  }
)
