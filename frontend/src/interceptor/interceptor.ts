import axios from 'axios'

const AUTH_ROUTES = ['/srop-login', '/srop-signup']

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = String(error?.config?.url ?? '')
    const isAuthRoute = AUTH_ROUTES.some((path) => url.includes(path))
    const status = error?.response?.status
    const message = String(error?.response?.data?.message ?? '')
    const isSessionError =
      status === 401 ||
      status === 419 ||
      (status === 403 && /token/i.test(message))

    if (isSessionError && !isAuthRoute) {
      window.dispatchEvent(new Event('auth:expired'))
    }

    return Promise.reject(error)
  }
)
